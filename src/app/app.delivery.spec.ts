import { DELIVERY_FILES } from '../mocks/delivery.mock';

describe('delivery of the public site', () => {
  it('should fetch every script and module preload of a built page at low priority', async () => {
    const elements = await DELIVERY_FILES.preloadedPage();
    const fetched = elements.filter(
      (node) =>
        (node.tagName === 'script' && node.hasAttribute('src')) ||
        (node.tagName === 'link' && node.getAttribute('rel') === 'modulepreload')
    );

    expect(fetched.map((node) => node.getAttribute('href') ?? node.getAttribute('src')).sort()).toEqual(
      ['chunk-home.js', 'chunk-part.js', 'chunk-shared.js', 'main-abc.js', 'main-abc.js']
    );
    expect(fetched.every((node) => node.getAttribute('fetchpriority') === 'low')).toBe(true);
  });

  it('should take no room for an empty media slot, so it adds no blank page, and keep a filled one', () => {
    const [empty, filled] = DELIVERY_FILES.figureDisplays();

    expect(empty).toBe('none');
    expect(filled).not.toBe('none');
  });
});
