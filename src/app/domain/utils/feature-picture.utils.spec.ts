import { FEATURE_PREVIEW_FIXTURES } from '../../../mocks/feature-preview.mock';
import { toFeaturePictures } from './feature-picture.utils';

const fixtures = FEATURE_PREVIEW_FIXTURES;

function render(html: string): HTMLElement {
  const container = document.createElement('div');
  container.innerHTML = toFeaturePictures(html);
  return container;
}

describe('toFeaturePictures', () => {
  it('should stack the phone preview, the full picture and the desktop preview in one feature box', () => {
    const frame = render(fixtures.previewedPair).firstElementChild;
    const [mobilePreview, full, desktopPreview] = Array.from(frame?.children ?? []);

    expect(frame?.className).toBe('img-feature feature-preview');
    expect(mobilePreview.className).toBe('feature-preview__placeholder feature-preview__placeholder--mobile');
    expect(mobilePreview.getAttribute('src')).toBe(fixtures.mobilePreview);
    expect(desktopPreview.className).toBe('feature-preview__placeholder feature-preview__placeholder--desktop');
    expect(desktopPreview.getAttribute('src')).toBe(fixtures.desktopPreview);
    [mobilePreview, desktopPreview].forEach(preview => expect(preview.getAttribute('alt')).toBe(''));
    expect(full.querySelector('source')?.getAttribute('srcset')).toBe(fixtures.fullSources[0]);
    expect(full.querySelector('source')?.getAttribute('media')).toBe(fixtures.desktopMedia);
    expect(full.querySelector('img')?.getAttribute('src')).toBe(fixtures.fullSources[1]);
  });

  it('should put each preview in the page only once', () => {
    const html = toFeaturePictures(fixtures.previewedPair);

    expect(html.split(fixtures.mobilePreview)).toHaveLength(2);
    expect(html.split(fixtures.desktopPreview)).toHaveLength(2);
  });

  it('should keep the alt text and real size on the full picture and drop the preview attribute', () => {
    const container = render(fixtures.previewedPair);
    const image = container.querySelector('.feature-preview__image');

    expect(image?.getAttribute('alt')).toBe('Phone view');
    expect([image?.getAttribute('width'), image?.getAttribute('height')]).toEqual(['540', '1054']);
    expect(image?.classList.contains('img-feature')).toBe(false);
    expect(image?.classList.contains('feature-preview__image--loading')).toBe(true);
    expect(container.querySelector('[data-preview]')).toBeNull();
  });

  it('should render a picture without previews as a single feature picture', () => {
    [fixtures.plainPair, fixtures.halfPreviewedPair].forEach(pair => {
      const container = render(pair);

      expect(container.querySelector('.feature-preview')).toBeNull();
      expect(container.querySelectorAll('picture')).toHaveLength(1);
      expect(container.querySelector('img')?.className).toBe('cms-image img-feature');
      expect(container.innerHTML).not.toContain('data:image');
    });
  });
});
