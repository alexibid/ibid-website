import { join } from 'node:path';
import type { FileSystemPort } from '../storage/file-system.service';
import type { FeatureVariantsBySource } from './feature-variant.util';
import { readWebpDimensions } from './image-dimensions.util';
import { encodePicturePreview } from './picture-preview.util';

export interface PictureSource {
  readonly src: string;
  readonly srcset: string;
  readonly preview?: string;
}

export type PictureSourcesBySource = ReadonlyMap<string, PictureSource>;

interface PictureFile {
  readonly source: string;
  readonly width: number;
  readonly content: Buffer;
}

interface PictureLibrary {
  readonly fs: FileSystemPort;
  readonly mediaDir: string;
  readonly variants: FeatureVariantsBySource;
}

const DENSITIES: readonly number[] = [1, 2, 3, 4];
const IMAGE_TAG = /<img\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
const SOURCE_ATTRIBUTE = /\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i;
const LOCAL_WEBP_SOURCE = /^\/images\/([a-zA-Z0-9_-][a-zA-Z0-9._-]*)\.webp$/;
const FEATURE_CLASS = /\bclass="[^"]*\bimg-feature\b/;

const PHONE_BOOK_WIDTH = 'min(97vw, calc((100vh - 100px) * 0.5128))';
const DESKTOP_PAGE_WIDTH = 'min(49vw, calc((100vh - 100px) * 0.6536))';
const PAGE_MARGINS = '48px';
const PHONE_TEXT_WIDTH = `calc(${PHONE_BOOK_WIDTH} - ${PAGE_MARGINS})`;
const DESKTOP_TEXT_WIDTH = `calc(${DESKTOP_PAGE_WIDTH} - ${PAGE_MARGINS})`;

export async function loadPictureSources(
  library: PictureLibrary,
  htmlPages: readonly string[],
): Promise<PictureSourcesBySource> {
  const sources = new Set(htmlPages.flatMap(imageTags).map(sourceOf));
  const entries = await Promise.all(
    [...sources].map(async (source): Promise<[string, PictureSource][]> => {
      const picture = await readPictureSource(library, source);
      return picture === undefined ? [] : [[source, picture]];
    }),
  );
  return new Map(entries.flat());
}

export function usePictureSources(html: string, pictures: PictureSourcesBySource): string {
  return html.replace(IMAGE_TAG, (tag) => {
    const picture = pictures.get(sourceOf(tag));
    return picture === undefined ? tag : withPictureSource(tag, picture);
  });
}

function withPictureSource(tag: string, picture: PictureSource): string {
  const isFeature = FEATURE_CLASS.test(tag);
  const desktopSize = isFeature ? DESKTOP_PAGE_WIDTH : DESKTOP_TEXT_WIDTH;
  const phoneSize = isFeature ? PHONE_BOOK_WIDTH : PHONE_TEXT_WIDTH;
  const preview = picture.preview === undefined ? '' : ` data-preview="${picture.preview}"`;
  const attributes =
    ` src="${picture.src}" srcset="${picture.srcset}"` +
    ` sizes="(min-width: 768px) ${desktopSize}, ${phoneSize}"${preview}`;
  return tag.replace(SOURCE_ATTRIBUTE, () => attributes);
}

async function readPictureSource(
  library: PictureLibrary,
  source: string,
): Promise<PictureSource | undefined> {
  const candidates = await readCandidates(library, source);
  const [smallest] = candidates;
  if (smallest === undefined) {
    return undefined;
  }
  const fallback = candidates.find((candidate) => candidate.source === source) ?? smallest;
  const preview = await encodePicturePreview(fallback.content);
  return {
    src: fallback.source,
    srcset: candidates.map((candidate) => `${candidate.source} ${candidate.width}w`).join(', '),
    ...(preview === undefined ? {} : { preview }),
  };
}

async function readCandidates(library: PictureLibrary, source: string): Promise<PictureFile[]> {
  const original = originalOf(library.variants, source);
  const densities = await readExistingFiles(library, densitySourcesOf(original));
  const files =
    densities.length > 0
      ? densities
      : await readExistingFiles(library, exportedSourcesOf(library.variants, original));
  const byWidth = new Map(files.map((file) => [file.width, file]));
  return [...byWidth.values()].sort((first, second) => first.width - second.width);
}

function originalOf(variants: FeatureVariantsBySource, source: string): string {
  const request = [...variants].find(([, variant]) => variant === source)?.[0];
  return request === undefined ? source : request.slice(request.indexOf(' ') + 1);
}

function exportedSourcesOf(variants: FeatureVariantsBySource, original: string): string[] {
  const exported = [...variants]
    .filter(([request]) => request.endsWith(` ${original}`))
    .map(([, variant]) => variant);
  return exported.length > 0 ? exported : [original];
}

function densitySourcesOf(source: string): string[] {
  const name = LOCAL_WEBP_SOURCE.exec(source)?.[1];
  return name === undefined ? [] : DENSITIES.map((density) => `/images/${name}-${density}x.webp`);
}

async function readExistingFiles(
  library: PictureLibrary,
  sources: readonly string[],
): Promise<PictureFile[]> {
  const files = await Promise.all(
    sources.map(async (source): Promise<PictureFile[]> => {
      const name = LOCAL_WEBP_SOURCE.exec(source)?.[1];
      const filePath = join(library.mediaDir, `${name}.webp`);
      if (name === undefined || !(await library.fs.exists(filePath))) {
        return [];
      }
      const content = await library.fs.readBuffer(filePath);
      return [{ source, content, width: readWebpDimensions(content).width }];
    }),
  );
  return files.flat();
}

function imageTags(html: string): string[] {
  return html.match(IMAGE_TAG) ?? [];
}

function sourceOf(tag: string): string {
  const match = SOURCE_ATTRIBUTE.exec(tag);
  return match?.[1] ?? match?.[2] ?? '';
}
