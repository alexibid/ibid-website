import sharp from 'sharp';

const MEDIA_DIR = '/virtual/images';

const DESKTOP_FEATURE_TAG =
  '<img class="cms-image img-feature img-feature--desktop" src="/images/cover-feature.webp" alt="Desk" width="720" height="1102">';
const MOBILE_FEATURE_TAG =
  '<img class="cms-image img-feature img-feature--mobile" src="/images/cover-feature-mobile.webp" alt="Phone" width="540" height="1054">';
const LATER_FEATURE_PAIR =
  '<img class="cms-image img-feature img-feature--desktop" src="/images/later-feature.webp" alt="" width="720" height="1102">' +
  '<img class="cms-image img-feature img-feature--mobile" src="/images/later-feature-mobile.webp" alt="" width="540" height="1054">';
const MISSING_FEATURE_PAIR =
  '<img class="cms-image img-feature img-feature--desktop" src="/images/missing-feature.webp" alt="" width="720" height="1102">' +
  '<img class="cms-image img-feature img-feature--mobile" src="/images/missing-feature-mobile.webp" alt="" width="540" height="1054">';

const CHAPTER_HTML = `<p>Intro</p>${DESKTOP_FEATURE_TAG}${MOBILE_FEATURE_TAG}<h2>Body</h2>${LATER_FEATURE_PAIR}`;

function detailedPixels(width: number, height: number): Buffer {
  const pixels = Buffer.alloc(width * height * 3);
  for (let offset = 0; offset < pixels.length; offset += 1) {
    const pixel = Math.floor(offset / 3);
    const [column, row] = [pixel % width, Math.floor(pixel / width)];
    pixels[offset] = (column * 7 + row * 3 + ((column * row) % 97) + (offset % 3) * 40) % 256;
  }
  return pixels;
}

export function createDetailedWebp(width: number, height: number): Promise<Buffer> {
  return sharp(detailedPixels(width, height), { raw: { width, height, channels: 3 } })
    .webp({ quality: 80 })
    .toBuffer();
}

export const FEATURE_PREVIEW_FIXTURES = {
  mediaDir: MEDIA_DIR,
  chapterHtml: CHAPTER_HTML,
  missingPairHtml: MISSING_FEATURE_PAIR,
  laterFeaturePair: LATER_FEATURE_PAIR,
  desktopSource: '/images/cover-feature.webp',
  mobileSource: '/images/cover-feature-mobile.webp',
  laterSources: ['/images/later-feature.webp', '/images/later-feature-mobile.webp'],
  desktopFile: `${MEDIA_DIR}/cover-feature.webp`,
  mobileFile: `${MEDIA_DIR}/cover-feature-mobile.webp`,
  laterFiles: [`${MEDIA_DIR}/later-feature.webp`, `${MEDIA_DIR}/later-feature-mobile.webp`],
  dataUrlPrefix: 'data:image/webp;base64,',
  staleDesktopTag: DESKTOP_FEATURE_TAG.replace(
    '<img',
    '<img data-preview="data:image/webp;base64,c3RhbGU="',
  ),
  mobileFeatureTag: MOBILE_FEATURE_TAG,
  minimumBitsPerPixel: 0.05,
} as const;
