import { PARKING_FIXTURES } from '../../../mocks/book-page-parking.mock';
import { isParked, park, parkedPictureSources, unpark } from './book-page-parking';

function blockWith(html: string): HTMLElement {
  const block = document.createElement('div');
  block.innerHTML = html;
  document.body.appendChild(block);
  return block;
}

describe('book page parking', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('should keep the height of a parked block and bring its content back when it is unparked', () => {
    const block = blockWith(PARKING_FIXTURES.textBlockHtml);

    park(block, PARKING_FIXTURES.measuredHeight);

    expect(isParked(block)).toBe(true);
    expect(block.childNodes).toHaveLength(0);
    expect(block.style.height).toBe(`${PARKING_FIXTURES.measuredHeight}px`);

    unpark(block);

    expect(isParked(block)).toBe(false);
    expect(block.querySelectorAll('p')).toHaveLength(2);
    expect(block.textContent).toContain('Second paragraph');
  });

  it('should park a picture by detaching its sources, tell them for prefetching and restore them', () => {
    const block = blockWith(PARKING_FIXTURES.pictureBlockHtml);
    const picture = block.querySelector('img');
    if (picture === null) throw new Error('Picture not found');

    park(picture, PARKING_FIXTURES.measuredHeight);

    expect(picture.hasAttribute('src')).toBe(false);
    expect(parkedPictureSources(picture)).toEqual([
      { src: PARKING_FIXTURES.pictureSrc, srcset: PARKING_FIXTURES.pictureSrcset }
    ]);

    unpark(picture);

    expect(picture.getAttribute('src')).toBe(PARKING_FIXTURES.pictureSrc);
    expect(picture.getAttribute('srcset')).toBe(PARKING_FIXTURES.pictureSrcset);
  });

  it('should never park a block that holds an anchor', () => {
    const block = blockWith(PARKING_FIXTURES.anchoredBlockHtml);

    park(block, PARKING_FIXTURES.measuredHeight);

    expect(isParked(block)).toBe(false);
    expect(block.querySelector('#section')).not.toBeNull();
  });
});
