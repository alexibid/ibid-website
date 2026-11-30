import { join } from 'node:path';
import sharp, { type Sharp } from 'sharp';
import type { FileSystemPort } from '../storage/file-system.service';
import { readWebpDimensions, type ImageDimensions } from './image-dimensions.util';

export type FeatureVariantsBySource = ReadonlyMap<string, string>;

type FormFactor = 'desktop' | 'mobile';

interface FeatureImageRequest {
  readonly source: string;
  readonly formFactor: FormFactor;
}

interface QualityLadder {
  readonly start: number;
  readonly floor: number;
}

interface FeatureVariantTarget {
  readonly width: number;
  readonly webp: QualityLadder;
  readonly webpBudgetBytes: number;
}

interface FeatureVariantPlan {
  readonly original: Buffer;
  readonly size: ImageDimensions;
  readonly target: FeatureVariantTarget;
}

type Encoder = (quality: number) => Promise<Buffer>;

export const FEATURE_VARIANT_TARGETS: Readonly<Record<FormFactor, FeatureVariantTarget>> =
  {
    desktop: {
      width: 720,
      webp: { start: 75, floor: 75 },
      webpBudgetBytes: Number.POSITIVE_INFINITY,
    },
    mobile: {
      width: 377,
      webp: { start: 70, floor: 60 },
      webpBudgetBytes: 16 * 1024,
    },
  };

const QUALITY_STEP = 5;
const ENCODER_EFFORT = 6;
const WEBP_EXTENSION = '.webp';
const FEATURE_IMAGE_TAG = /<img\b[^>]*\bimg-feature--(?:desktop|mobile)\b[^>]*>/g;
const SOURCE_ATTRIBUTE = /\ssrc="([^"]+)"/;
const LOCAL_WEBP_SOURCE = /^\/images\/([a-zA-Z0-9_-][a-zA-Z0-9._-]*\.webp)$/;

export async function exportFeatureVariants(
  fs: FileSystemPort,
  mediaDir: string,
  htmlPages: readonly string[],
): Promise<FeatureVariantsBySource> {
  const requests = new Map(
    htmlPages.flatMap(featureImageTags).map((tag) => [keyOf(tag), requestOf(tag)] as const),
  );
  const entries = await Promise.all(
    [...requests].map(async ([key, request]): Promise<[string, string][]> => {
      const variant = await exportSourceVariant(fs, mediaDir, request);
      return variant === undefined ? [] : [[key, variant]];
    }),
  );
  return new Map(entries.flat());
}

export function useFeatureVariants(html: string, variants: FeatureVariantsBySource): string {
  return html.replace(FEATURE_IMAGE_TAG, (tag) => {
    const variant = variants.get(keyOf(tag));
    return variant === undefined ? tag : tag.replace(`src="${sourceOf(tag)}"`, `src="${variant}"`);
  });
}

export function featureVariantSize(
  original: ImageDimensions,
  target: Pick<ImageDimensions, 'width'>,
): ImageDimensions {
  const scale = Math.min(1, target.width / original.width);
  return {
    width: Math.round(original.width * scale),
    height: Math.round(original.height * scale),
  };
}

export async function encodeFeatureVariant(plan: FeatureVariantPlan): Promise<Buffer> {
  const resized = (): Sharp => sharp(plan.original).resize(plan.size.width, plan.size.height);
  return encodeWithin(
    (quality) => resized().webp({ quality, effort: ENCODER_EFFORT }).toBuffer(),
    plan.target.webp,
    plan.target.webpBudgetBytes,
  );
}

async function encodeWithin(
  encode: Encoder,
  ladder: QualityLadder,
  limitBytes: number,
): Promise<Buffer> {
  const encoded = await encode(ladder.start);
  const nextQuality = ladder.start - QUALITY_STEP;
  return encoded.length < limitBytes || nextQuality < ladder.floor
    ? encoded
    : encodeWithin(encode, { ...ladder, start: nextQuality }, limitBytes);
}

async function exportSourceVariant(
  fs: FileSystemPort,
  mediaDir: string,
  request: FeatureImageRequest,
): Promise<string | undefined> {
  const fileName = LOCAL_WEBP_SOURCE.exec(request.source)?.[1];
  const filePath = join(mediaDir, fileName ?? '');
  if (fileName === undefined || !(await fs.exists(filePath))) {
    return undefined;
  }
  const original = await fs.readBuffer(filePath);
  const target = FEATURE_VARIANT_TARGETS[request.formFactor];
  const size = featureVariantSize(readWebpDimensions(original), target);
  const variantName = `${fileName.slice(0, -WEBP_EXTENSION.length)}-${size.width}x${size.height}`;
  await ensureVariantFile(fs, join(mediaDir, `${variantName}.webp`), { original, size, target });
  return `/images/${variantName}.webp`;
}

async function ensureVariantFile(
  fs: FileSystemPort,
  filePath: string,
  plan: FeatureVariantPlan,
): Promise<void> {
  if (await fs.exists(filePath)) {
    return;
  }
  await fs.writeFileAtomic(filePath, await encodeFeatureVariant(plan));
}

function featureImageTags(html: string): string[] {
  return html.match(FEATURE_IMAGE_TAG) ?? [];
}

function sourceOf(tag: string): string {
  return SOURCE_ATTRIBUTE.exec(tag)?.[1] ?? '';
}

function requestOf(tag: string): FeatureImageRequest {
  const formFactor = /\bimg-feature--desktop\b/.test(tag) ? 'desktop' : 'mobile';
  return { source: sourceOf(tag), formFactor };
}

function keyOf(tag: string): string {
  const { source, formFactor } = requestOf(tag);
  return `${formFactor} ${source}`;
}
