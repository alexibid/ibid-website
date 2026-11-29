import { PageType } from '../app/domain/models/page-type.enum';
import type { CmsRouteData } from '../app/domain/models/cms.interface';

const FEATURE_COVER_HTML =
  '<img class="img-feature img-feature--desktop" src="/images/cover-desktop.webp" width="1600" height="900" alt="">' +
  '<img class="img-feature img-feature--mobile" src="/images/cover-mobile.webp" width="800" height="1200" alt="">';

const LANDSCAPE_IMAGE_HTML =
  '<img class="img-landscape-a" src="/images/harbour.webp" srcset="/images/harbour-2x.webp 2x" ' +
  'width="1200" height="800" alt="">';

const UNSIZED_IMAGE_HTML = '<img src="/images/unsized.webp" alt="">';

const PICTURE_ELEMENT_HTML =
  '<picture><source media="(min-width: 768px)" srcset="/images/wide.webp" width="1600" height="900">' +
  '<img src="/images/narrow.webp" width="800" height="1200" alt=""></picture>';

const PARAGRAPH_HTML = '<p>Alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima.</p>';

const PICTURE_CHAPTER_HTML =
  FEATURE_COVER_HTML + PARAGRAPH_HTML + LANDSCAPE_IMAGE_HTML + PARAGRAPH_HTML + UNSIZED_IMAGE_HTML + PARAGRAPH_HTML;

const PICTURE_CHAPTER_PAGE: CmsRouteData = {
  pageId: 'pt/pictures', title: 'Pictures', lang: 'pt', type: PageType.Chapter,
  content: PICTURE_CHAPTER_HTML, metadata: { location: 'IV' }, location: 'IV'
};

export const OFFLINE_PICTURE_FIXTURES = {
  featureCoverHtml: FEATURE_COVER_HTML,
  landscapeImageHtml: LANDSCAPE_IMAGE_HTML,
  unsizedImageHtml: UNSIZED_IMAGE_HTML,
  pictureElementHtml: PICTURE_ELEMENT_HTML,
  pictureChapterHtml: PICTURE_CHAPTER_HTML,
  pictureChapterPage: PICTURE_CHAPTER_PAGE,
  pictureFileUrls: [
    '/images/cover-desktop.webp', '/images/cover-mobile.webp', '/images/harbour.webp',
    '/images/harbour-2x.webp', '/images/unsized.webp', '/images/wide.webp', '/images/narrow.webp'
  ],
  placeholderPrefix: 'data:image/svg+xml,',
  desktopMedia: '(min-width: 768px)',
  pictureViewport: { width: 1010, height: 770 }
} as const;

export function collectPictureReferences(root: ParentNode): readonly string[] {
  const images = Array.from(root.querySelectorAll('img'));
  const sources = Array.from(root.querySelectorAll('source'));
  return [
    ...images.map(image => image.getAttribute('src') ?? ''),
    ...images.flatMap(image => (image.hasAttribute('srcset') ? [image.getAttribute('srcset') ?? ''] : [])),
    ...sources.map(source => source.getAttribute('srcset') ?? '')
  ];
}

export function decodePlaceholder(reference: string): string {
  return decodeURIComponent(reference.slice(OFFLINE_PICTURE_FIXTURES.placeholderPrefix.length));
}
