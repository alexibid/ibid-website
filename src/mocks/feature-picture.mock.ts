function featureImage(formFactor: 'desktop' | 'mobile', source: string, size: string): string {
  const alt = formFactor === 'mobile' ? 'Phone view' : '';
  return `<img class="cms-image img-feature img-feature--${formFactor}" src="${source}" alt="${alt}" ${size}>`;
}

const VARIANT_PAIR =
  featureImage('desktop', '/images/cover-720x1102.webp', 'width="720" height="1102"') +
  featureImage('mobile', '/images/cover-mobile-372x726.webp', 'width="372" height="726"');

const ORIGINAL_PAIR =
  featureImage('desktop', '/images/cover.webp', 'width="720" height="1102"') +
  featureImage('mobile', '/images/cover-mobile.webp', 'width="540" height="1054"');

const DESKTOP_CANDIDATES = '/images/cover-1x.webp 720w, /images/cover-2x.webp 1440w';
const MOBILE_CANDIDATES = '/images/cover-mobile-1x.webp 372w, /images/cover-mobile-2x.webp 744w';
const SIZES = '(min-width: 768px) 49vw, 97vw';

function responsive(candidates: string): string {
  return `width="720" height="1102" srcset="${candidates}" sizes="${SIZES}"`;
}

const RESPONSIVE_PAIR =
  featureImage('desktop', '/images/cover-1x.webp', responsive(DESKTOP_CANDIDATES)) +
  featureImage('mobile', '/images/cover-mobile-1x.webp', responsive(MOBILE_CANDIDATES));

const WIDE_PREVIEW = 'data:image/webp;base64,V0lERQ==';

const PREVIEW_PAIR =
  featureImage('desktop', '/images/cover-1x.webp', `data-preview="${WIDE_PREVIEW}"`) +
  featureImage('mobile', '/images/cover-mobile-1x.webp', 'data-preview="data:image/webp;base64,UEhPTkU="');

const LCP_PICTURE =
  `<picture><source type="image/webp" media="(min-width: 768px)" srcset="${DESKTOP_CANDIDATES}" sizes="${SIZES}">` +
  `<img src="/images/cover-mobile-1x.webp" srcset="${MOBILE_CANDIDATES}" sizes="${SIZES}" alt="Phone view"></picture>`;

export const LCP_PRELOAD_FIXTURES = {
  html: `<main>${LCP_PICTURE}</main>`,
  imagePath: [0, 0, 1],
  expectedPreloads: [
    { srcset: DESKTOP_CANDIDATES, sizes: SIZES, media: '(min-width: 768px)', priority: 'high' },
    { srcset: MOBILE_CANDIDATES, sizes: SIZES, media: '(max-width: 767.98px)', priority: 'high' }
  ]
} as const;

export const FEATURE_PICTURE_FIXTURES = {
  previewPair: PREVIEW_PAIR,
  widePreview: WIDE_PREVIEW,
  responsivePair: RESPONSIVE_PAIR,
  desktopCandidates: DESKTOP_CANDIDATES,
  mobileCandidates: MOBILE_CANDIDATES,
  sizes: SIZES,
  variantPair: VARIANT_PAIR,
  originalPair: ORIGINAL_PAIR,
  variantChapterHtml: `${VARIANT_PAIR}<p>Body</p>`,
  variantFileUrls: ['/images/cover-720x1102.webp', '/images/cover-mobile-372x726.webp'],
  originalSources: ['/images/cover.webp', '/images/cover-mobile.webp'],
  desktopMedia: '(min-width: 768px)',
  placeholderPrefix: 'data:image/svg+xml,',
  densityDescriptor: /\s\d+(?:\.\d+)?x\b|,/
} as const;
