import sharp, { type Metadata } from 'sharp';
import { createGradientWebp, FEATURE_VARIANT_FIXTURES } from '../mocks/feature-variant.mock';
import { createMockFileSystem } from '../mocks/file-system.mock';
import {
  exportFeatureVariants,
  FEATURE_VARIANT_TARGETS,
  featureVariantSize,
  useFeatureVariants,
} from './feature-variant.util';

const fixtures = FEATURE_VARIANT_FIXTURES;

async function createMediaFileSystem(): Promise<ReturnType<typeof createMockFileSystem>> {
  const [desktop, mobile] = await Promise.all([
    createGradientWebp(1440, 2204),
    createGradientWebp(540, 1054),
  ]);
  return createMockFileSystem({ [fixtures.desktopFile]: desktop, [fixtures.mobileFile]: mobile });
}

async function metadataOf(content: string | Buffer | undefined): Promise<Metadata> {
  if (!Buffer.isBuffer(content)) throw new Error('Variant file was not written as a buffer');
  return sharp(content).metadata();
}

describe('featureVariantSize', () => {
  it('should scale a larger original down to cover the displayed size', () => {
    const size = featureVariantSize({ width: 1440, height: 2204 }, FEATURE_VARIANT_TARGETS.desktop);

    expect(size).toEqual({ width: 720, height: 1102 });
  });

  it('should never upscale an original smaller than the displayed size', () => {
    const size = featureVariantSize({ width: 300, height: 460 }, FEATURE_VARIANT_TARGETS.desktop);

    expect(size).toEqual({ width: 300, height: 460 });
  });
});

describe('exportFeatureVariants', () => {
  it('should write a WebP and an AVIF at the exact 1x size of each feature image', async () => {
    const fs = await createMediaFileSystem();

    const variants = await exportFeatureVariants(fs, fixtures.mediaDir, [fixtures.featurePairHtml]);
    const [desktopWebp, desktopAvif, mobileWebp, mobileAvif] = await Promise.all(
      fixtures.variantFiles.map((file) => metadataOf(fs.getFile(file))),
    );

    expect(variants.get(fixtures.desktopSource)).toBe(fixtures.desktopVariant);
    expect(variants.get(fixtures.mobileSource)).toBe(fixtures.mobileVariant);
    expect([desktopWebp.format, desktopAvif.format]).toEqual(['webp', 'heif']);
    [desktopWebp, desktopAvif].forEach((variant) =>
      expect([variant.width, variant.height]).toEqual([720, 1102]),
    );
    [mobileWebp, mobileAvif].forEach((variant) =>
      expect([variant.width, variant.height]).toEqual([372, 726]),
    );
  });

  it('should keep a small original at its own size instead of upscaling it', async () => {
    const fs = createMockFileSystem({ [fixtures.smallFile]: await createGradientWebp(300, 460) });

    const variants = await exportFeatureVariants(fs, fixtures.mediaDir, [fixtures.smallFeatureHtml]);

    expect(variants.get(fixtures.smallSource)).toBe(fixtures.smallVariant);
  });

  it('should reuse variants that already exist without encoding them again', async () => {
    const fs = await createMediaFileSystem();
    fixtures.variantFiles.forEach((file) => fs.seedFile(file, fixtures.existingVariantContent));

    const variants = await exportFeatureVariants(fs, fixtures.mediaDir, [fixtures.featurePairHtml]);

    expect(variants.get(fixtures.desktopSource)).toBe(fixtures.desktopVariant);
    expect(fs.getAtomicWrites()).toEqual([]);
    fixtures.variantFiles.forEach((file) =>
      expect(fs.getFile(file)).toBe(fixtures.existingVariantContent),
    );
  });

  it('should skip feature images that are missing or not local WebP files', async () => {
    const fs = createMockFileSystem();

    const variants = await exportFeatureVariants(fs, fixtures.mediaDir, [
      fixtures.unexportableFeaturesHtml,
    ]);

    expect(variants.size).toBe(0);
    expect(fs.getAtomicWrites()).toEqual([]);
  });
});

describe('useFeatureVariants', () => {
  it('should point each exported feature image at its variant and leave the others untouched', () => {
    const variants = new Map([[fixtures.desktopSource, fixtures.desktopVariant]]);

    const html = useFeatureVariants(fixtures.featurePairHtml, variants);

    expect(html).toContain(`src="${fixtures.desktopVariant}"`);
    expect(html).toContain(`src="${fixtures.mobileSource}"`);
    expect(html).not.toContain(`src="${fixtures.desktopSource}"`);
  });
});
