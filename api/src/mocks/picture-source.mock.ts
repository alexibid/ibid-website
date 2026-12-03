import sharp from 'sharp';
import { CONFIG_MOCK_ENVS } from './static-export-fixtures.mock';

const MEDIA_DIR = CONFIG_MOCK_ENVS.configured['MEDIA_DIR'] ?? '';

const PAGE_HTML =
  '<img class="cms-image img-feature img-feature--desktop" src="/images/cover-feature-desktop.webp" alt="Cover">' +
  '<img class="cms-image img-feature img-feature--mobile" src="/images/cover-feature-mobile.webp" alt="Cover phone">' +
  '<img class="cms-image" src="/images/photo.webp" alt="Photo" data-caption="A caption">' +
  '<img class="cms-image" src="/images/diagram.webp" alt="Diagram">' +
  '<img src="https://cdn.example.com/remote.webp" alt="Remote">';

function createGradientWebp(width: number, height: number): Promise<Buffer> {
  return sharp({
    create: { width, height, channels: 3, background: { r: 120, g: 90, b: 60 } },
  })
    .webp({ quality: 80 })
    .toBuffer();
}

function createTransparentWebp(): Promise<Buffer> {
  return sharp({ create: { width: 200, height: 100, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0.5 } } })
    .webp()
    .toBuffer();
}

function createNoiseWebp(): Promise<Buffer> {
  const width = 640;
  const height = 640;
  const pixels = Buffer.alloc(width * height * 3);
  pixels.forEach((_value, offset) => {
    pixels[offset] = Math.imul(offset + 1, 2654435761) >>> 24;
  });
  return sharp(pixels, { raw: { width, height, channels: 3 } }).webp({ quality: 100 }).toBuffer();
}

async function createMediaFiles(): Promise<Record<string, Buffer>> {
  const picture = await createGradientWebp(403, 285);
  const files = [
    'cover-feature-desktop-1x', 'cover-feature-desktop-1-75x', 'cover-feature-desktop-2x',
    'cover-feature-desktop-3x', 'cover-feature-desktop-4x',
    'cover-feature-mobile-1x', 'cover-feature-mobile-2x',
    'photo-desktop-1x', 'photo-desktop-1-75x', 'photo-desktop-2x', 'photo-desktop-3x',
    'photo-mobile-1x', 'photo-mobile-1-75x', 'photo-mobile-2x', 'photo-mobile-3x',
    'photo-1x', 'photo-2x',
  ];
  return {
    ...Object.fromEntries(files.map((name) => [`${MEDIA_DIR}/${name}.webp`, picture])),
    [`${MEDIA_DIR}/diagram.webp`]: await createTransparentWebp(),
  };
}

export const PICTURE_SOURCE_FIXTURES = {
  createMediaFiles,
  createNoise: createNoiseWebp,
  pageRows: [
    {
      id: 'pictures-en',
      title: 'Pictures',
      content: PAGE_HTML,
      type: 'chapter',
      lang: 'en',
      location: 'I',
      metadata: { location: 'I' },
    },
  ],
  pageFile: `${CONFIG_MOCK_ENVS.configured['STATIC_PAGES_DIR']}/en/pictures-en.html`,
  desktopFeature: {
    src: '/images/cover-feature-desktop-1x.webp',
    srcset:
      '/images/cover-feature-desktop-1x.webp 1x, /images/cover-feature-desktop-1-75x.webp 1.75x, ' +
      '/images/cover-feature-desktop-2x.webp 2x, /images/cover-feature-desktop-3x.webp 3x',
    width: '403',
    height: '285',
  },
  mobileFeature: {
    src: '/images/cover-feature-mobile-1x.webp',
    srcset: '/images/cover-feature-mobile-1x.webp 1x, /images/cover-feature-mobile-2x.webp 2x',
    width: '403',
    height: '285',
  },
  gallery: {
    src: '/images/photo-mobile-1x.webp',
    srcset:
      '/images/photo-mobile-1x.webp 1x, /images/photo-mobile-1-75x.webp 1.75x, ' +
      '/images/photo-mobile-2x.webp 2x, /images/photo-mobile-3x.webp 3x',
    desktopSource:
      '<source type="image/webp" media="(min-width: 768px)" srcset="' +
      '/images/photo-desktop-1x.webp 1x, /images/photo-desktop-1-75x.webp 1.75x, ' +
      '/images/photo-desktop-2x.webp 2x, /images/photo-desktop-3x.webp 3x">',
    caption: '<figcaption class="cms-figure__caption">A caption</figcaption>',
  },
  diagram: {
    src: '/images/diagram.webp',
    srcset: undefined,
    width: '200',
    height: '100',
  },
  remoteTag: '<img src="https://cdn.example.com/remote.webp" alt="Remote">',
} as const;
