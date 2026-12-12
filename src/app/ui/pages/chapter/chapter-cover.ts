import { markTallPictures } from '../../../domain/utils/picture-shape.utils';
import { toFeaturePictures } from '../../../domain/utils/feature-picture.utils';
import { parseWithoutPictureFiles } from './offline-pictures';

export interface ChapterParts {
  readonly cover: string;
  readonly body: string;
}

const FEATURE_IMAGE = String.raw`<img\b[^>]*\bimg-feature\b[^>]*>`;
const OPENING_FEATURE = new RegExp(`${FEATURE_IMAGE}(?:\\s*${FEATURE_IMAGE})*`);

function addLazyLoading(html: string): string {
  return html.replace(/<img\b(?![^>]*\bloading=)/g, '<img loading="lazy"');
}

export function splitChapterCover(content: string): ChapterParts {
  const marked = markTallPictures(content);
  const cover = OPENING_FEATURE.exec(marked)?.[0] ?? '';
  return { cover: toFeaturePictures(cover), body: addLazyLoading(toFeaturePictures(marked.replace(cover, ''))) };
}

export function prependProbeCover(probe: HTMLElement, cover: string): void {
  if (!cover) return;
  const element = document.createElement('div');
  element.className = 'page-body page-cover';
  element.append(parseWithoutPictureFiles(cover));
  probe.prepend(element);
}
