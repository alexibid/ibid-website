import { readFileSync } from 'node:fs';

const DESKTOP_PREVIEW = 'data:image/webp;base64,UklGRkRFU0s=';
const MOBILE_PREVIEW = 'data:image/webp;base64,UklGUlBIT05F';

const DESKTOP_IMAGE =
  '<img class="cms-image img-feature img-feature--desktop" src="/images/cover-feature.webp" alt="Desk view" ' +
  'width="720" height="1102"';
const MOBILE_IMAGE =
  '<img class="cms-image img-feature img-feature--mobile" src="/images/cover-feature-mobile.webp" alt="Phone view" ' +
  'width="540" height="1054"';

function withPreview(image: string, preview: string): string {
  return image.replace('<img', `<img data-preview="${preview}"`);
}

const PREVIEWED_PAIR = `${withPreview(DESKTOP_IMAGE, DESKTOP_PREVIEW)}>${withPreview(MOBILE_IMAGE, MOBILE_PREVIEW)}>`;
const PLAIN_PAIR = `${DESKTOP_IMAGE}>${MOBILE_IMAGE}>`;
const HALF_PREVIEWED_PAIR = `${withPreview(DESKTOP_IMAGE, DESKTOP_PREVIEW)}>${MOBILE_IMAGE}>`;

function readRevealScript(): string {
  const page = readFileSync('apps/ibid-website/src/index.html', 'utf8');
  const script = /<script>([\s\S]*?)<\/script>/.exec(page)?.[1];
  if (!script) throw new Error('index.html has no inline script');
  return script;
}

export const FEATURE_PREVIEW_FIXTURES = {
  desktopPreview: DESKTOP_PREVIEW,
  mobilePreview: MOBILE_PREVIEW,
  previewedPair: PREVIEWED_PAIR,
  plainPair: PLAIN_PAIR,
  halfPreviewedPair: HALF_PREVIEWED_PAIR,
  previewedChapterHtml: `<p>Opening words.</p>${PREVIEWED_PAIR}<h2>Body</h2><p>More words.</p>`,
  fullSources: ['/images/cover-feature.webp', '/images/cover-feature-mobile.webp'],
  desktopMedia: '(min-width: 768px)',
  stylesheet: 'apps/ibid-website/src/styles/components/_book-base.scss',
  revealScript: readRevealScript,
  loadingClass: 'feature-preview__image--loading'
} as const;
