import {
  OFFLINE_PICTURE_FIXTURES,
  collectPictureReferences,
  decodePlaceholder
} from '../../../../mocks/offline-pictures.mock';
import { parseWithoutPictureFiles, readImageDimensions } from './offline-pictures';

const { landscapeImageHtml, pictureElementHtml, unsizedImageHtml, pictureFileUrls, placeholderPrefix, desktopMedia } =
  OFFLINE_PICTURE_FIXTURES;

function renderOffline(html: string): HTMLElement {
  const container = document.createElement('div');
  container.append(parseWithoutPictureFiles(html));
  return container;
}

describe('parseWithoutPictureFiles', () => {
  it('should replace every img src, img srcset and picture source with an inline placeholder', () => {
    const container = renderOffline(landscapeImageHtml + pictureElementHtml + unsizedImageHtml);
    const references = collectPictureReferences(container);

    expect(references.length).toBe(4);
    references.forEach(reference => expect(reference.startsWith(placeholderPrefix)).toBe(true));
    pictureFileUrls.forEach(url => expect(container.innerHTML).not.toContain(url));
  });

  it('should keep width, height and source media queries so the copy takes the room of the real picture', () => {
    const container = renderOffline(landscapeImageHtml + pictureElementHtml);
    const [landscape, narrow] = Array.from(container.querySelectorAll('img'));
    const source = container.querySelector('source');

    expect([landscape.getAttribute('width'), landscape.getAttribute('height')]).toEqual(['1200', '800']);
    expect(decodePlaceholder(landscape.getAttribute('src') ?? '')).toContain('width="1200" height="800"');
    expect(decodePlaceholder(narrow.getAttribute('src') ?? '')).toContain('width="800" height="1200"');
    expect(source?.getAttribute('media')).toBe(desktopMedia);
    expect(decodePlaceholder(source?.getAttribute('srcset') ?? '')).toContain('width="1600" height="900"');
  });

  it('should give an image without dimensions an empty placeholder instead of its file', () => {
    const image = renderOffline(unsizedImageHtml).querySelector('img');

    expect(image?.getAttribute('src')?.startsWith(placeholderPrefix)).toBe(true);
    expect(decodePlaceholder(image?.getAttribute('src') ?? '')).toContain('width="0" height="0"');
    expect(image && readImageDimensions(image)).toEqual({ width: 0, height: 0 });
  });
});
