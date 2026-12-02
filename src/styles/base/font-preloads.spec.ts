import { BUILD_FIXTURES, FONT_EXPECTATIONS, SITE_FILES } from '../../mocks/font-delivery.mock';
import { type ParsedElement, parseHtmlElements } from '../../mocks/html-parse.mock';
import { loadStaticCssTools } from '../../mocks/static-css-tools.mock';

async function builtHeadElements(): Promise<readonly ParsedElement[]> {
  const { parseBundle, serializeUnits, criticalIdsOf, fontPreloadsOf, buildHeadMarkup } = await loadStaticCssTools();
  const bundle = parseBundle('layout', BUILD_FIXTURES.fontFaceBundle);
  const markup = buildHeadMarkup({
    criticalCss: serializeUnits(bundle, criticalIdsOf(bundle.units, [])),
    files: BUILD_FIXTURES.pageStylesheets,
    fonts: fontPreloadsOf(BUILD_FIXTURES.firstViewMeasurements),
    images: []
  });
  return parseHtmlElements(`<head>${markup}</head>`);
}

describe('Built page head', () => {
  it('should preload with crossorigin exactly the fonts the first view uses', async () => {
    const links = (await builtHeadElements()).filter(
      el => el.tagName === 'link' && el.getAttribute('rel') === 'preload' && el.getAttribute('as') === 'font'
    );

    expect(links.map(link => ({
      href: link.getAttribute('href'),
      media: link.getAttribute('media') ?? '',
      crossorigin: link.hasAttribute('crossorigin')
    }))).toEqual(BUILD_FIXTURES.expectedFontPreloads);
  });

  it('should keep fonts out of the stylesheet chain by preloading them first and inlining their faces', async () => {
    const elements = await builtHeadElements();
    const preloads = elements
      .filter(el => el.tagName === 'link' && el.getAttribute('rel') === 'preload')
      .map(link => link.getAttribute('as'));
    const style = elements.find(el => el.tagName === 'style');

    expect(preloads).toEqual(['font', 'font', 'font']);
    expect(style?.textContent).toContain('@font-face');
    expect(style?.textContent).not.toContain('.unused');
  });

  it('should hold at most three preconnects and none to a font origin', async () => {
    const pages = [await builtHeadElements(), parseHtmlElements(SITE_FILES.indexPage())];

    pages.forEach(elements => {
      const links = elements.filter(el => el.tagName === 'link' && el.getAttribute('rel') === 'preconnect');
      const origins = links.map(link => link.getAttribute('href') ?? '');
      expect(origins.length).toBeLessThanOrEqual(FONT_EXPECTATIONS.maximumPreconnects);
      origins.forEach(origin => expect(origin).not.toMatch(FONT_EXPECTATIONS.fontOrigin));
    });
  });
});
