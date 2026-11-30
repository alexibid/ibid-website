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

export const FEATURE_PICTURE_FIXTURES = {
  variantPair: VARIANT_PAIR,
  originalPair: ORIGINAL_PAIR,
  variantChapterHtml: `${VARIANT_PAIR}<p>Body</p>`,
  variantFileUrls: ['/images/cover-720x1102.webp', '/images/cover-mobile-372x726.webp'],
  originalSources: ['/images/cover.webp', '/images/cover-mobile.webp'],
  desktopMedia: '(min-width: 768px)',
  placeholderPrefix: 'data:image/svg+xml,',
  densityDescriptor: /\s\d+(?:\.\d+)?x\b|,/
} as const;
