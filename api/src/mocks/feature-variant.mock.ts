import sharp from 'sharp';

const MEDIA_DIR = '/virtual/images';

const DESKTOP_SOURCE = '/images/cover-feature.webp';
const MOBILE_SOURCE = '/images/cover-feature-mobile.webp';
const SMALL_SOURCE = '/images/small-feature.webp';

function featureImage(formFactor: 'desktop' | 'mobile', source: string, size: string): string {
  return `<img class="cms-image img-feature img-feature--${formFactor}" src="${source}" alt="" ${size}>`;
}

const FEATURE_PAIR_HTML =
  featureImage('desktop', DESKTOP_SOURCE, 'width="720" height="1102"') +
  featureImage('mobile', MOBILE_SOURCE, 'width="540" height="1054"');

const SMALL_FEATURE_HTML = featureImage('desktop', SMALL_SOURCE, 'width="300" height="460"');

const UNEXPORTABLE_FEATURES_HTML =
  '<img class="cms-image img-feature img-feature--desktop" src="/images/missing-feature.webp" alt="">' +
  '<img class="cms-image img-feature img-feature--mobile" src="https://cdn.example.com/remote.webp" alt="">';

export function createGradientWebp(width: number, height: number): Promise<Buffer> {
  return sharp({
    create: { width, height, channels: 3, background: { r: 120, g: 90, b: 60 } },
  })
    .webp({ quality: 80 })
    .toBuffer();
}

export const FEATURE_VARIANT_FIXTURES = {
  mediaDir: MEDIA_DIR,
  desktopSource: DESKTOP_SOURCE,
  mobileSource: MOBILE_SOURCE,
  smallSource: SMALL_SOURCE,
  desktopFile: `${MEDIA_DIR}/cover-feature.webp`,
  mobileFile: `${MEDIA_DIR}/cover-feature-mobile.webp`,
  smallFile: `${MEDIA_DIR}/small-feature.webp`,
  featurePairHtml: FEATURE_PAIR_HTML,
  smallFeatureHtml: SMALL_FEATURE_HTML,
  unexportableFeaturesHtml: UNEXPORTABLE_FEATURES_HTML,
  desktopVariant: '/images/cover-feature-720x1102.webp',
  mobileVariant: '/images/cover-feature-mobile-372x726.webp',
  smallVariant: '/images/small-feature-300x460.webp',
  variantFiles: [
    `${MEDIA_DIR}/cover-feature-720x1102.webp`,
    `${MEDIA_DIR}/cover-feature-720x1102.avif`,
    `${MEDIA_DIR}/cover-feature-mobile-372x726.webp`,
    `${MEDIA_DIR}/cover-feature-mobile-372x726.avif`,
  ],
  existingVariantContent: Buffer.from('existing variant'),
} as const;
