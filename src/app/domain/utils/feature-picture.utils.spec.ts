import { FEATURE_PICTURE_FIXTURES } from '../../../mocks/feature-picture.mock';
import { toFeaturePictures } from './feature-picture.utils';

const fixtures = FEATURE_PICTURE_FIXTURES;

function render(html: string): HTMLElement {
  const container = document.createElement('div');
  container.innerHTML = toFeaturePictures(html);
  return container;
}

function describeSources(container: HTMLElement): readonly (readonly (string | null)[])[] {
  return Array.from(container.querySelectorAll('source'), source => [
    source.getAttribute('type'), source.getAttribute('media'), source.getAttribute('srcset')
  ]);
}

describe('toFeaturePictures', () => {
  it('should offer only WebP for the desktop and the phone variant in one native picture', () => {
    const container = render(fixtures.variantPair);

    expect(container.querySelectorAll('picture.img-feature-picture')).toHaveLength(1);
    expect(describeSources(container)).toEqual([
      ['image/webp', fixtures.desktopMedia, fixtures.variantFileUrls[0]]
    ]);
    expect(container.querySelector('img')?.getAttribute('src')).toBe(fixtures.variantFileUrls[1]);
  });

  it('should give every source a single file at its exact size, with no density descriptors', () => {
    const container = render(fixtures.variantPair);
    const desktopSource = container.querySelector('source');
    const mobileImage = container.querySelector('img');

    container.querySelectorAll('source').forEach(source =>
      expect(source.getAttribute('srcset')).not.toMatch(fixtures.densityDescriptor)
    );
    expect(container.querySelector('img')?.hasAttribute('srcset')).toBe(false);
    expect([desktopSource?.getAttribute('width'), desktopSource?.getAttribute('height')]).toEqual(['720', '1102']);
    expect([mobileImage?.getAttribute('width'), mobileImage?.getAttribute('height')]).toEqual(['372', '726']);
  });

  it('should keep the alt text and size on the phone image and drop its mobile modifier', () => {
    const image = render(fixtures.variantPair).querySelector('img');

    expect(image?.getAttribute('alt')).toBe('Phone view');
    expect([image?.getAttribute('width'), image?.getAttribute('height')]).toEqual(['372', '726']);
    expect(image?.className).toBe('cms-image img-feature');
  });

  it('should offer no AVIF source for originals that have no exported variant', () => {
    const container = render(fixtures.originalPair);

    expect(describeSources(container)).toEqual([['image/webp', fixtures.desktopMedia, fixtures.originalSources[0]]]);
    expect(container.querySelector('img')?.getAttribute('src')).toBe(fixtures.originalSources[1]);
  });
});
