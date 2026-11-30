import { join } from 'node:path';
import sharp, { type Sharp } from 'sharp';
import type { FileSystemPort } from '../storage/file-system.service';
import { readWebpDimensions, type ImageDimensions } from './image-dimensions.util';

export type FeatureVariantsBySource = ReadonlyMap<string, string>;

interface QualityLadder {
  readonly start: number;
  readonly floor: number;
}

interface FeatureVariantTarget extends ImageDimensions {
  readonly webp: QualityLadder;
  readonly webpBudgetBytes: number;
  readonly avif: QualityLadder;
}

interface FeatureVariantPlan {
  readonly original: Buffer;
  readonly size: ImageDimensions;
  readonly target: FeatureVariantTarget;
}

interface FeatureVariantFiles {
  readonly webpPath: string;
  readonly avifPath: string;
}

type Encoder = (quality: number) => Promise<Buffer>;

export const FEATURE_VARIANT_TARGETS: Readonly<Record<'desktop' | 'mobile', FeatureVariantTarget>> =
  {
    desktop: {
      width: 720,
      height: 1102,
      webp: { start: 75, floor: 75 },
      webpBudgetBytes: Number.POSITIVE_INFINITY,
      avif: { start: 55, floor: 40 },
    },
    mobile: {
      width: 372,
      height: 726,
      webp: { start: 70, floor: 60 },
      webpBudgetBytes: 16 * 1024,
      avif: { start: 50, floor: 40 },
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
  const targetsBySource = new Map(
    htmlPages.flatMap(featureImageTags).map((tag): [string, FeatureVariantTarget] => [
      sourceOf(tag),
      targetOf(tag),
    ]),
  );
  const entries = await Promise.all(
    [...targetsBySource].map(([source, target]) =>
      exportSourceVariants(fs, mediaDir, { source, target }),
    ),
  );
  return new Map(entries.flat());
}

export function useFeatureVariants(html: string, variants: FeatureVariantsBySource): string {
  return html.replace(FEATURE_IMAGE_TAG, (tag) => {
    const source = sourceOf(tag);
    const variant = variants.get(source);
    return variant === undefined ? tag : tag.replace(`src="${source}"`, `src="${variant}"`);
  });
}

export function featureVariantSize(
  original: ImageDimensions,
  target: ImageDimensions,
): ImageDimensions {
  const coverScale = Math.max(target.width / original.width, target.height / original.height);
  const scale = Math.min(1, coverScale);
  return {
    width: Math.round(original.width * scale),
    height: Math.round(original.height * scale),
  };
}

export async function encodeFeatureVariant(
  plan: FeatureVariantPlan,
): Promise<{ readonly webp: Buffer; readonly avif: Buffer }> {
  const resized = (): Sharp => sharp(plan.original).resize(plan.size.width, plan.size.height);
  const webp = await encodeWithin(
    (quality) => resized().webp({ quality, effort: ENCODER_EFFORT }).toBuffer(),
    plan.target.webp,
    plan.target.webpBudgetBytes,
  );
  const avif = await encodeWithin(
    (quality) => resized().avif({ quality, effort: ENCODER_EFFORT }).toBuffer(),
    plan.target.avif,
    webp.length,
  );
  return { webp, avif };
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

async function exportSourceVariants(
  fs: FileSystemPort,
  mediaDir: string,
  image: { readonly source: string; readonly target: FeatureVariantTarget },
): Promise<[string, string][]> {
  const fileName = LOCAL_WEBP_SOURCE.exec(image.source)?.[1];
  const filePath = join(mediaDir, fileName ?? '');
  if (fileName === undefined || !(await fs.exists(filePath))) {
    return [];
  }
  const original = await fs.readBuffer(filePath);
  const size = featureVariantSize(readWebpDimensions(original), image.target);
  const variantName = `${fileName.slice(0, -WEBP_EXTENSION.length)}-${size.width}x${size.height}`;
  const files = {
    webpPath: join(mediaDir, `${variantName}.webp`),
    avifPath: join(mediaDir, `${variantName}.avif`),
  };
  await ensureVariantFiles(fs, files, { original, size, target: image.target });
  return [[image.source, `/images/${variantName}.webp`]];
}

async function ensureVariantFiles(
  fs: FileSystemPort,
  files: FeatureVariantFiles,
  plan: FeatureVariantPlan,
): Promise<void> {
  const existing = await Promise.all([fs.exists(files.webpPath), fs.exists(files.avifPath)]);
  if (existing.every(Boolean)) {
    return;
  }
  const encoded = await encodeFeatureVariant(plan);
  await fs.writeFileAtomic(files.webpPath, encoded.webp);
  await fs.writeFileAtomic(files.avifPath, encoded.avif);
}

function featureImageTags(html: string): string[] {
  return html.match(FEATURE_IMAGE_TAG) ?? [];
}

function sourceOf(tag: string): string {
  return SOURCE_ATTRIBUTE.exec(tag)?.[1] ?? '';
}

function targetOf(tag: string): FeatureVariantTarget {
  return /\bimg-feature--desktop\b/.test(tag)
    ? FEATURE_VARIANT_TARGETS.desktop
    : FEATURE_VARIANT_TARGETS.mobile;
}
