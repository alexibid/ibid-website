import { join } from 'node:path';
import type { FileSystemPort } from '../storage/file-system.service';
import { encodePicturePreview } from './picture-preview.util';

export interface PictureSource {
  readonly src: string;
  readonly srcset: string;
  readonly desktopSrcset?: string;
  readonly preview?: string;
}

export type PictureSourcesByTag = ReadonlyMap<string, PictureSource>;

export interface PictureLibrary {
  readonly fs: FileSystemPort;
  readonly mediaDir: string;
}

type Device = 'desktop' | 'mobile';

interface PictureRequest {
  readonly key: string;
  readonly base: string;
  readonly device: Device | undefined;
}

interface DeviceFiles {
  readonly src: string;
  readonly srcset: string;
  readonly content: Buffer;
}

const DEVICES: readonly Device[] = ['desktop', 'mobile'];
const DENSITIES: readonly number[] = [1, 1.75, 2, 3];
const DESKTOP_MEDIA = '(min-width: 768px)';
const WEBP_TYPE = 'image/webp';
const IMAGE_TAG = /<img\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
const SOURCE_ATTRIBUTE = /\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i;
const RESPONSIVE_ATTRIBUTES = /\s(?:srcset|sizes|data-preview)\s*=\s*(?:"[^"]*"|'[^']*')/gi;
const LOCAL_WEBP_SOURCE = /^\/images\/([a-zA-Z0-9_-][a-zA-Z0-9._-]*)\.webp$/;
const FEATURE_DEVICE = /\bclass="[^"]*\bimg-feature--(desktop|mobile)\b/;
const DENSITY_SUFFIX = /-(?:1-75|[1-4])x$/;
const DEVICE_SUFFIX = /-(?:desktop|mobile)$/;

export async function loadPictureSources(
  library: PictureLibrary,
  htmlPages: readonly string[],
): Promise<PictureSourcesByTag> {
  const requests = new Map(
    htmlPages
      .flatMap(imageTags)
      .flatMap((tag) => requestOf(tag) ?? [])
      .map((request) => [request.key, request] as const),
  );
  const entries = await Promise.all(
    [...requests.values()].map(async (request): Promise<[string, PictureSource][]> => {
      const picture = await readPictureSource(library, request);
      return picture === undefined ? [] : [[request.key, picture]];
    }),
  );
  return new Map(entries.flat());
}

export function usePictureSources(html: string, pictures: PictureSourcesByTag): string {
  return html.replace(IMAGE_TAG, (tag) => {
    const request = requestOf(tag);
    const picture = request === undefined ? undefined : pictures.get(request.key);
    return picture === undefined ? tag : withPictureSource(tag, picture);
  });
}

function withPictureSource(tag: string, picture: PictureSource): string {
  const preview = picture.preview === undefined ? '' : ` data-preview="${picture.preview}"`;
  const attributes = ` src="${picture.src}" srcset="${picture.srcset}"${preview}`;
  const image = tag.replace(RESPONSIVE_ATTRIBUTES, '').replace(SOURCE_ATTRIBUTE, () => attributes);
  return picture.desktopSrcset === undefined ? image : wrapInPicture(image, picture.desktopSrcset);
}

function wrapInPicture(image: string, desktopSrcset: string): string {
  const source = `<source type="${WEBP_TYPE}" media="${DESKTOP_MEDIA}" srcset="${desktopSrcset}">`;
  return `<picture>${source}${image}</picture>`;
}

async function readPictureSource(
  library: PictureLibrary,
  request: PictureRequest,
): Promise<PictureSource | undefined> {
  if (request.device !== undefined) {
    return toPictureSource(await readDeviceFiles(library, request.base, request.device));
  }
  const [desktop, mobile] = await Promise.all(
    DEVICES.map((device) => readDeviceFiles(library, request.base, device)),
  );
  const picture = await toPictureSource(mobile ?? desktop);
  const isForBothDevices = desktop !== undefined && mobile !== undefined;
  return picture === undefined || !isForBothDevices
    ? picture
    : { ...picture, desktopSrcset: desktop.srcset };
}

async function toPictureSource(files: DeviceFiles | undefined): Promise<PictureSource | undefined> {
  if (files === undefined) {
    return undefined;
  }
  const preview = await encodePicturePreview(files.content);
  return {
    src: files.src,
    srcset: files.srcset,
    ...(preview === undefined ? {} : { preview }),
  };
}

async function readDeviceFiles(
  library: PictureLibrary,
  base: string,
  device: Device,
): Promise<DeviceFiles | undefined> {
  const sources = DENSITIES.map((density) => ({
    density,
    src: `/images/${base}-${device}-${densitySuffixOf(density)}.webp`,
  }));
  const existing = (
    await Promise.all(
      sources.map(async (source) =>
        (await library.fs.exists(fileOf(library, source.src))) ? [source] : [],
      ),
    )
  ).flat();
  const [first] = existing;
  if (first === undefined) {
    return undefined;
  }
  return {
    src: first.src,
    srcset: existing.map(({ src, density }) => `${src} ${density}x`).join(', '),
    content: await library.fs.readBuffer(fileOf(library, first.src)),
  };
}

function fileOf(library: PictureLibrary, source: string): string {
  return join(library.mediaDir, source.slice('/images/'.length));
}

function densitySuffixOf(density: number): string {
  return `${String(density).replace('.', '-')}x`;
}

function requestOf(tag: string): PictureRequest | undefined {
  const source = sourceOf(tag);
  const name = LOCAL_WEBP_SOURCE.exec(source)?.[1];
  if (name === undefined) {
    return undefined;
  }
  const device = deviceOf(tag);
  const base = name.replace(DENSITY_SUFFIX, '').replace(DEVICE_SUFFIX, '');
  return { key: `${device ?? 'gallery'} ${source}`, base, device };
}

function deviceOf(tag: string): Device | undefined {
  const name = FEATURE_DEVICE.exec(tag)?.[1];
  return DEVICES.find((device) => device === name);
}

function imageTags(html: string): string[] {
  return html.match(IMAGE_TAG) ?? [];
}

function sourceOf(tag: string): string {
  const match = SOURCE_ATTRIBUTE.exec(tag);
  return match?.[1] ?? match?.[2] ?? '';
}
