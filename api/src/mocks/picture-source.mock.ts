import sharp from 'sharp';
import { createGradientWebp } from './feature-variant.mock';
import { CONFIG_MOCK_ENVS } from './static-export-fixtures.mock';

const MEDIA_DIR = CONFIG_MOCK_ENVS.configured['MEDIA_DIR'] ?? '';

const PAGE_HTML =
  '<img class="cms-image img-landscape" src="/images/photo.webp" alt="Photo">' +
  '<img class="cms-image" src="/images/diagram.webp" alt="Diagram">' +
  '<img src="https://cdn.example.com/remote.webp" alt="Remote">';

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
  const [source, oneTimes, twoTimes, diagram] = await Promise.all([
    createGradientWebp(900, 600),
    createGradientWebp(600, 400),
    createGradientWebp(1200, 800),
    createTransparentWebp(),
  ]);
  return {
    [`${MEDIA_DIR}/photo.webp`]: source,
    [`${MEDIA_DIR}/photo-1x.webp`]: oneTimes,
    [`${MEDIA_DIR}/photo-2x.webp`]: twoTimes,
    [`${MEDIA_DIR}/diagram.webp`]: diagram,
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
  photo: {
    src: '/images/photo-1x.webp',
    srcset: '/images/photo-1x.webp 600w, /images/photo-2x.webp 1200w',
    width: '600',
    height: '400',
  },
  diagram: {
    src: '/images/diagram.webp',
    srcset: '/images/diagram.webp 200w',
    width: '200',
    height: '100',
  },
  remoteTag: '<img src="https://cdn.example.com/remote.webp" alt="Remote">',
} as const;
