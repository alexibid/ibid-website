import sharp from 'sharp';
import { createDetailedWebp, FEATURE_PREVIEW_FIXTURES } from '../mocks/feature-preview.mock';
import { createMockFileSystem } from '../mocks/file-system.mock';
import {
  addFeaturePreviews,
  encodeFeaturePreview,
  FEATURE_PREVIEW_TARGETS,
  loadFeaturePreviews,
} from './feature-preview.util';

const fixtures = FEATURE_PREVIEW_FIXTURES;

async function createMediaFileSystem(): Promise<ReturnType<typeof createMockFileSystem>> {
  const [desktop, mobile] = await Promise.all([
    createDetailedWebp(720, 1102),
    createDetailedWebp(540, 1054),
  ]);
  return createMockFileSystem({
    [fixtures.desktopFile]: desktop,
    [fixtures.mobileFile]: mobile,
    [fixtures.laterFiles[0]]: desktop,
    [fixtures.laterFiles[1]]: mobile,
  });
}

function decodeDataUrl(dataUrl: string | undefined): Buffer {
  expect(dataUrl?.startsWith(fixtures.dataUrlPrefix)).toBe(true);
  return Buffer.from((dataUrl ?? '').slice(fixtures.dataUrlPrefix.length), 'base64');
}

describe('encodeFeaturePreview', () => {
  it.each(Object.entries(FEATURE_PREVIEW_TARGETS))(
    'should encode the %s preview as a WebP at its displayed size with enough bytes to count as LCP',
    async (_name, target) => {
      const preview = await encodeFeaturePreview(await createDetailedWebp(720, 1102), target);
      const metadata = await sharp(preview).metadata();
      const bitsPerPixel = (preview.length * 8) / (target.width * target.height);

      expect(metadata.format).toBe('webp');
      expect([metadata.width, metadata.height]).toEqual([target.width, target.height]);
      expect(preview.length).toBeGreaterThanOrEqual(target.minBytes);
      expect(bitsPerPixel).toBeGreaterThan(fixtures.minimumBitsPerPixel);
    },
  );
});

describe('loadFeaturePreviews', () => {
  it('should build previews from the local files of the first feature pair only', async () => {
    const fs = await createMediaFileSystem();

    const previews = await loadFeaturePreviews(fs, fixtures.mediaDir, [fixtures.chapterHtml]);
    const desktop = await sharp(decodeDataUrl(previews.get(fixtures.desktopSource))).metadata();
    const mobile = await sharp(decodeDataUrl(previews.get(fixtures.mobileSource))).metadata();

    expect([...previews.keys()].sort()).toEqual([fixtures.mobileSource, fixtures.desktopSource]);
    expect([desktop.width, desktop.height]).toEqual([
      FEATURE_PREVIEW_TARGETS.desktop.width,
      FEATURE_PREVIEW_TARGETS.desktop.height,
    ]);
    expect([mobile.width, mobile.height]).toEqual([
      FEATURE_PREVIEW_TARGETS.mobile.width,
      FEATURE_PREVIEW_TARGETS.mobile.height,
    ]);
    fixtures.laterFiles.forEach((file) => expect(fs.readBuffer).not.toHaveBeenCalledWith(file));
  });

  it('should skip a feature picture whose file is not in the media folder', async () => {
    const fs = createMockFileSystem();

    const previews = await loadFeaturePreviews(fs, fixtures.mediaDir, [fixtures.missingPairHtml]);

    expect(previews.size).toBe(0);
  });
});

describe('addFeaturePreviews', () => {
  it('should inline the previews into the first feature pair and leave later pictures untouched', async () => {
    const fs = await createMediaFileSystem();
    const previews = await loadFeaturePreviews(fs, fixtures.mediaDir, [fixtures.chapterHtml]);

    const html = addFeaturePreviews(fixtures.chapterHtml, previews);
    const images = Array.from(html.matchAll(/<img\b[^>]*>/g), (match) => match[0]);

    expect(images[0]).toContain(`data-preview="${previews.get(fixtures.desktopSource)}"`);
    expect(images[1]).toContain(`data-preview="${previews.get(fixtures.mobileSource)}"`);
    expect(html).toContain(fixtures.laterFeaturePair);
    expect(html.match(/data-preview=/g)).toHaveLength(2);
  });

  it('should replace a stale preview and drop it when the file has no preview', () => {
    const stalePair = `${fixtures.staleDesktopTag}${fixtures.mobileFeatureTag}`;
    const fresh = new Map([[fixtures.desktopSource, `${fixtures.dataUrlPrefix}ZnJlc2g=`]]);

    expect(addFeaturePreviews(stalePair, fresh)).toContain(
      'data-preview="data:image/webp;base64,ZnJlc2g="',
    );
    expect(addFeaturePreviews(stalePair, new Map())).not.toContain('data-preview');
  });
});
