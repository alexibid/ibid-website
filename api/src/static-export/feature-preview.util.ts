import { join } from 'node:path';
import sharp from 'sharp';
import type { FileSystemPort } from '../storage/file-system.service';

export interface FeaturePreviewTarget {
  readonly width: number;
  readonly height: number;
  readonly minBytes: number;
}

export type FeaturePreviewsBySource = ReadonlyMap<string, string>;

interface FeatureImageTag {
  readonly source: string;
  readonly tag: string;
}

interface PreviewDetail {
  readonly quality: number;
  readonly blurSigma: number;
}

export const FEATURE_PREVIEW_TARGETS: Readonly<Record<'desktop' | 'mobile', FeaturePreviewTarget>> =
  {
    desktop: { width: 550, height: 840, minBytes: 3380 },
    mobile: { width: 379, height: 738, minBytes: 2253 },
  };

const PREVIEW_DETAILS: readonly PreviewDetail[] = [
  ...[16, 12].map((blurSigma) => ({ quality: 5, blurSigma })),
  ...[12, 8, 6, 4, 3, 2.5, 2, 1.5, 1, 0.5].map((blurSigma) => ({ quality: 20, blurSigma })),
  ...[30, 40, 50, 60, 70, 80].map((quality) => ({ quality, blurSigma: 0 })),
];

const MOST_DETAILED: PreviewDetail = { quality: 90, blurSigma: 0 };

const FIRST_FEATURE_PAIR =
  /<img\b[^>]*\bimg-feature--desktop\b[^>]*>\s*<img\b[^>]*\bimg-feature--mobile\b[^>]*>/;
const IMAGE_TAG = /<img\b[^>]*>/g;
const SOURCE_ATTRIBUTE = /\ssrc="([^"]+)"/;
const LOCAL_WEBP_SOURCE = /^\/images\/([a-zA-Z0-9_-][a-zA-Z0-9._-]*\.webp)$/;
const PREVIEW_ATTRIBUTE = /\sdata-preview="[^"]*"/;
const DATA_URL_PREFIX = 'data:image/webp;base64,';

export async function encodeFeaturePreview(
  image: Buffer,
  target: FeaturePreviewTarget,
): Promise<Buffer> {
  for (const detail of PREVIEW_DETAILS) {
    const preview = await encodeAtDetail(image, target, detail);
    if (preview.length >= target.minBytes) {
      return preview;
    }
  }
  return encodeAtDetail(image, target, MOST_DETAILED);
}

export async function loadFeaturePreviews(
  fs: FileSystemPort,
  mediaDir: string,
  htmlPages: readonly string[],
): Promise<FeaturePreviewsBySource> {
  const tagsBySource = new Map(
    htmlPages.flatMap(firstFeatureImages).map((tag): [string, string] => [sourceOf(tag), tag]),
  );
  const entries = await Promise.all(
    [...tagsBySource].map(([source, tag]) => readSourcePreview(fs, mediaDir, { source, tag })),
  );
  return new Map(entries.flat());
}

export function addFeaturePreviews(html: string, previews: FeaturePreviewsBySource): string {
  return html.replace(FIRST_FEATURE_PAIR, (pair) =>
    pair.replace(IMAGE_TAG, (tag) => withPreview(tag, previews.get(sourceOf(tag)))),
  );
}

function encodeAtDetail(
  image: Buffer,
  target: FeaturePreviewTarget,
  detail: PreviewDetail,
): Promise<Buffer> {
  const resized = sharp(image).resize(target.width, target.height, { fit: 'cover' });
  const softened = detail.blurSigma > 0 ? resized.blur(detail.blurSigma) : resized;
  return softened.webp({ quality: detail.quality, effort: 6 }).toBuffer();
}

function firstFeatureImages(html: string): string[] {
  return FIRST_FEATURE_PAIR.exec(html)?.[0].match(IMAGE_TAG) ?? [];
}

function sourceOf(tag: string): string {
  return SOURCE_ATTRIBUTE.exec(tag)?.[1] ?? '';
}

function targetOf(tag: string): FeaturePreviewTarget {
  return /\bimg-feature--desktop\b/.test(tag)
    ? FEATURE_PREVIEW_TARGETS.desktop
    : FEATURE_PREVIEW_TARGETS.mobile;
}

async function readSourcePreview(
  fs: FileSystemPort,
  mediaDir: string,
  image: FeatureImageTag,
): Promise<[string, string][]> {
  const fileName = LOCAL_WEBP_SOURCE.exec(image.source)?.[1];
  const filePath = join(mediaDir, fileName ?? '');
  if (fileName === undefined || !(await fs.exists(filePath))) {
    return [];
  }
  const preview = await encodeFeaturePreview(await fs.readBuffer(filePath), targetOf(image.tag));
  return [[image.source, `${DATA_URL_PREFIX}${preview.toString('base64')}`]];
}

function withPreview(tag: string, preview: string | undefined): string {
  const cleared = tag.replace(PREVIEW_ATTRIBUTE, '');
  return preview === undefined
    ? cleared
    : cleared.replace(/^<img\b/, `<img data-preview="${preview}"`);
}
