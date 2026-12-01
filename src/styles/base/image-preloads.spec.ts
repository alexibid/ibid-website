import { LCP_PRELOAD_FIXTURES } from '../../mocks/feature-picture.mock';
import { loadStaticCssTools } from '../../mocks/static-css-tools.mock';

async function builtHead(): Promise<Document> {
  const { lcpPreloadsOf, buildHeadMarkup } = await loadStaticCssTools();
  const markup = buildHeadMarkup({
    criticalCss: '',
    files: [],
    fonts: [],
    images: lcpPreloadsOf(LCP_PRELOAD_FIXTURES.html, [LCP_PRELOAD_FIXTURES.imagePath])
  });
  return new DOMParser().parseFromString(`<head>${markup}</head>`, 'text/html');
}

describe('Built page head images', () => {
  it('should preload the desktop and the phone file of the feature picture on media that never overlap', async () => {
    const links = Array.from((await builtHead()).querySelectorAll('link[rel="preload"][as="image"]'));

    expect(links.map(link => ({
      srcset: link.getAttribute('imagesrcset'),
      sizes: link.getAttribute('imagesizes'),
      media: link.getAttribute('media'),
      priority: link.getAttribute('fetchpriority')
    }))).toEqual(LCP_PRELOAD_FIXTURES.expectedPreloads);
  });
});
