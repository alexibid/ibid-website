import { LCP_PRELOAD_FIXTURES } from '../../mocks/feature-picture.mock';
import { type ParsedElement, parseHtmlElements } from '../../mocks/html-parse.mock';
import { loadStaticCssTools } from '../../mocks/static-css-tools.mock';

async function builtHeadElements(): Promise<readonly ParsedElement[]> {
  const { lcpPreloadsOf, buildHeadMarkup } = await loadStaticCssTools();
  const markup = buildHeadMarkup({
    criticalCss: '',
    files: [],
    fonts: [],
    images: lcpPreloadsOf(LCP_PRELOAD_FIXTURES.html, [LCP_PRELOAD_FIXTURES.imagePath])
  });
  return parseHtmlElements(`<head>${markup}</head>`);
}

describe('Built page head images', () => {
  it('should preload the desktop and the phone file of the feature picture on media that never overlap', async () => {
    const links = (await builtHeadElements()).filter(
      el => el.tagName === 'link' && el.getAttribute('rel') === 'preload' && el.getAttribute('as') === 'image'
    );

    expect(links.map(link => ({
      srcset: link.getAttribute('imagesrcset'),
      sizes: link.getAttribute('imagesizes'),
      media: link.getAttribute('media'),
      priority: link.getAttribute('fetchpriority')
    }))).toEqual(LCP_PRELOAD_FIXTURES.expectedPreloads);
  });
});
