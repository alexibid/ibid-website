import { BUILD_FIXTURES, FONT_EXPECTATIONS, SITE_FILES } from '../../mocks/font-delivery.mock';
import { loadStaticCssTools } from '../../mocks/static-css-tools.mock';

async function builtHead(): Promise<Document> {
  const { parseBundle, serializeUnits, criticalIdsOf, fontPreloadsOf, buildHeadMarkup } = await loadStaticCssTools();
  const bundle = parseBundle('layout', BUILD_FIXTURES.fontFaceBundle);
  const markup = buildHeadMarkup({
    criticalCss: serializeUnits(bundle, criticalIdsOf(bundle.units, [])),
    files: BUILD_FIXTURES.pageStylesheets,
    fonts: fontPreloadsOf(BUILD_FIXTURES.firstViewMeasurements),
    images: []
  });
  return new DOMParser().parseFromString(`<head>${markup}</head>`, 'text/html');
}

describe('Built page head', () => {
  it('should preload with crossorigin exactly the fonts the first view uses', async () => {
    const links = Array.from((await builtHead()).querySelectorAll('link[rel="preload"][as="font"]'));

    expect(links.map(link => ({
      href: link.getAttribute('href'),
      media: link.getAttribute('media') ?? '',
      crossorigin: link.hasAttribute('crossorigin')
    }))).toEqual(BUILD_FIXTURES.expectedFontPreloads);
  });

  it('should keep fonts out of the stylesheet chain by preloading them first and inlining their faces', async () => {
    const head = await builtHead();
    const preloads = Array.from(head.querySelectorAll('link[rel="preload"]'), link => link.getAttribute('as'));

    expect(preloads).toEqual(['font', 'font', 'font', 'style']);
    expect(head.querySelector('style')?.textContent).toContain('@font-face');
    expect(head.querySelector('style')?.textContent).not.toContain('.unused');
  });

  it('should hold at most three preconnects and none to a font origin', async () => {
    const pages = [await builtHead(), new DOMParser().parseFromString(SITE_FILES.indexPage(), 'text/html')];

    pages.forEach(page => {
      const links = page.querySelectorAll('link[rel="preconnect"]');
      const origins = Array.from(links, link => link.getAttribute('href') ?? '');
      expect(origins.length).toBeLessThanOrEqual(FONT_EXPECTATIONS.maximumPreconnects);
      origins.forEach(origin => expect(origin).not.toMatch(FONT_EXPECTATIONS.fontOrigin));
    });
  });
});
