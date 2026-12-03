import { toFeaturePictures } from './domain/utils/feature-picture.utils';
import { DEV_DIFF_FIXTURES, loadBuiltPagesTool, loadDevDiffTool, loadStaticHeadTools } from '../mocks/dev-diff.mock';

describe('dev-diff check', () => {
  it('should parse all accepted differences and reasons from the README single source and reject missing or duplicate entries', async () => {
    const { parseAcceptedDifferences } = await loadDevDiffTool();

    const entries = parseAcceptedDifferences(DEV_DIFF_FIXTURES.validReadme);
    expect(entries.map((entry) => entry.id)).toEqual(DEV_DIFF_FIXTURES.expectedRuleIds);
    expect(entries.every((entry) => entry.difference.length > 0 && entry.reason.length > 0)).toBe(true);
    expect(() => parseAcceptedDifferences(DEV_DIFF_FIXTURES.missingSectionReadme)).toThrow();
    expect(() => parseAcceptedDifferences(DEV_DIFF_FIXTURES.missingRuleReadme)).toThrow();
    expect(() => parseAcceptedDifferences(DEV_DIFF_FIXTURES.duplicateRuleReadme)).toThrow();
  });

  it('should pass and report the compared page count when development and exported outputs match outside accepted differences', async () => {
    const { parseAcceptedDifferences, compareOutputs } = await loadDevDiffTool();
    const acceptedIds = parseAcceptedDifferences(DEV_DIFF_FIXTURES.validReadme).map((entry) => entry.id);

    const result = compareOutputs({
      devPages: DEV_DIFF_FIXTURES.cleanDevPages,
      buildPages: DEV_DIFF_FIXTURES.cleanBuildPages,
      acceptedIds
    });

    expect(result.differences).toEqual([]);
    expect(result.pageCount).toBe(1);
    expect(result.triggeredIds).toEqual(expect.arrayContaining([...DEV_DIFF_FIXTURES.expectedRuleIds]));
  });

  it('should fail and name the page and difference when picture srcset 1x-3x, preview, or DOM differs outside the accepted list', async () => {
    const { compareOutputs } = await loadDevDiffTool();

    const srcsetDiff = compareOutputs({
      devPages: DEV_DIFF_FIXTURES.mismatchedSrcsetDevPages,
      buildPages: DEV_DIFF_FIXTURES.cleanBuildPages,
      acceptedIds: DEV_DIFF_FIXTURES.expectedRuleIds
    });
    expect(srcsetDiff.differences).toEqual(
      expect.arrayContaining([expect.stringContaining('/pt: picture[0]'), expect.stringContaining('srcset mismatch')])
    );

    const previewDiff = compareOutputs({
      devPages: DEV_DIFF_FIXTURES.mismatchedPreviewDevPages,
      buildPages: DEV_DIFF_FIXTURES.cleanBuildPages,
      acceptedIds: DEV_DIFF_FIXTURES.expectedRuleIds
    });
    expect(previewDiff.differences).toEqual(
      expect.arrayContaining([expect.stringContaining('/pt: picture[0] img style mismatch')])
    );

    const domDiff = compareOutputs({
      devPages: DEV_DIFF_FIXTURES.unacceptedDomDevPages,
      buildPages: DEV_DIFF_FIXTURES.cleanBuildPages,
      acceptedIds: DEV_DIFF_FIXTURES.expectedRuleIds
    });
    expect(domDiff.differences).toEqual(
      expect.arrayContaining([expect.stringContaining('/pt: DOM/head mismatch')])
    );
  });

  it('should reject head image preload differences when DEV-DIFF-01 is not in the accepted list', async () => {
    const { comparePage } = await loadDevDiffTool();
    const withoutPreloadException = DEV_DIFF_FIXTURES.expectedRuleIds.filter((id) => id !== 'DEV-DIFF-01');

    const result = comparePage({
      route: '/pt',
      devHtml: DEV_DIFF_FIXTURES.cleanDevPages[0].html,
      buildHtml: DEV_DIFF_FIXTURES.cleanBuildPages[1].html,
      acceptedIds: withoutPreloadException
    });

    expect(result.differences.some((diff) => diff.includes('/pt: DOM/head mismatch'))).toBe(true);
  });

  it('should follow SEO02 and SEO03 on head image preloads and SEO17 and SEO18 on picture markup in both development and exported outputs', async () => {
    const [{ comparePage }, { tagsOf, attributeOf }, staticHead] = await Promise.all([
      loadDevDiffTool(),
      loadBuiltPagesTool(),
      loadStaticHeadTools()
    ]);

    const pictureMarkup = toFeaturePictures(DEV_DIFF_FIXTURES.rawFeaturePairHtml);
    const devHtml = `<html lang="pt"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><main>${pictureMarkup}<img class="cms-image" src="/images/chapter-2.webp" alt="Chapter 2" width="600" height="400"></main></body></html>`;

    const priorityPaths = staticHead.priorityImagePathsOf(devHtml, [[0, 0, 1], [0, 1]], staticHead.priorityImageClass);
    expect(priorityPaths).toEqual([[0, 0, 1]]);

    const markup = staticHead.buildHeadMarkup({
      criticalCss: '',
      files: [],
      fonts: [],
      images: staticHead.lcpPreloadsOf(devHtml, priorityPaths, staticHead.media.mobile)
    });
    const prepared = staticHead.lazyLoadOffscreenImages(staticHead.prioritizeImages(devHtml, priorityPaths), priorityPaths);
    const buildHtml = staticHead.injectHead(prepared, {
      markup,
      manifest: { id: staticHead.manifestId, content: { desktopMedia: staticHead.media.desktop, bundles: {} } }
    });

    const comparison = comparePage({
      route: '/pt',
      devHtml,
      buildHtml,
      acceptedIds: ['DEV-DIFF-01', 'DEV-DIFF-02']
    });
    expect(comparison.differences).toEqual([]);
    expect(comparison.triggeredIds).toContain('DEV-DIFF-01');

    for (const html of [devHtml, buildHtml]) {
      const [htmlTag] = tagsOf(html, 'html');
      expect(attributeOf(htmlTag ?? '', 'lang')).toBe('pt');

      const sources = tagsOf(html, 'source');
      expect(sources).toHaveLength(1);
      expect(attributeOf(sources[0], 'media')).toBe(staticHead.media.desktop);
      expect(attributeOf(sources[0], 'type')).toBe('image/webp');

      const imgs = tagsOf(html, 'img');
      expect(imgs).toHaveLength(2);
      for (const img of imgs) {
        expect(attributeOf(img, 'alt').trim().length).toBeGreaterThan(0);
        expect(Number(attributeOf(img, 'width'))).toBeGreaterThan(0);
        expect(Number(attributeOf(img, 'height'))).toBeGreaterThan(0);
      }

      const featureImg = imgs[0];
      const srcset = attributeOf(featureImg, 'srcset');
      for (const density of ['1x', '1.75x', '2x', '3x']) {
        expect(srcset).toContain(density);
      }
      expect(attributeOf(featureImg, 'sizes').length).toBeGreaterThan(0);
    }

    const devPreloads = tagsOf(devHtml, 'link').filter((tag) => attributeOf(tag, 'as') === 'image');
    expect(devPreloads).toHaveLength(0);

    const buildPreloads = tagsOf(buildHtml, 'link').filter(
      (tag) => attributeOf(tag, 'rel') === 'preload' && attributeOf(tag, 'as') === 'image'
    );
    expect(buildPreloads).toHaveLength(2);
    expect(buildPreloads.map((tag) => attributeOf(tag, 'media'))).toEqual([
      staticHead.media.desktop,
      staticHead.media.mobile
    ]);
    for (const preload of buildPreloads) {
      expect(attributeOf(preload, 'fetchpriority')).toBe('high');
      expect(attributeOf(preload, 'imagesrcset').length).toBeGreaterThan(0);
    }

    const buildImgs = tagsOf(buildHtml, 'img');
    expect(attributeOf(buildImgs[0], 'decoding')).toBe('sync');
    expect(attributeOf(buildImgs[0], 'loading')).toBe('');
    expect(attributeOf(buildImgs[1], 'loading')).toBe('lazy');
  });
});
