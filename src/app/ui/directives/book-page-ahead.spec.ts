import { AHEAD_FIXTURES, PARKING_FIXTURES } from '../../../mocks/book-page-parking.mock';
import { type PageBlock } from './book-page-blocks';
import { aheadPictureUrls } from './book-page-ahead';
import { park } from './book-page-parking';

function parkedPicture(html: string): HTMLElement {
  const wrapper = document.createElement('div');
  wrapper.innerHTML = html;
  document.body.appendChild(wrapper);
  const picture = wrapper.querySelector('img');
  if (picture === null) throw new Error('Picture not found');
  park(picture, AHEAD_FIXTURES.measuredHeight);
  return picture;
}

function blockOf(element: HTMLElement, first: number, last: number): PageBlock {
  return { element, first, last, height: AHEAD_FIXTURES.measuredHeight };
}

const insideRing = (first: number, last: number): boolean =>
  first >= AHEAD_FIXTURES.insideFirst && last <= AHEAD_FIXTURES.insideLast;

describe('aheadPictureUrls', () => {
  const { insideFirst, insideLast, target } = AHEAD_FIXTURES;

  afterEach(() => {
    document.body.replaceChildren();
  });

  it('should give the picked url of parked single-page pictures inside the ahead ring only', () => {
    const inside = blockOf(parkedPicture(PARKING_FIXTURES.pictureBlockHtml), insideFirst, insideFirst);
    const outside = blockOf(parkedPicture(AHEAD_FIXTURES.secondPictureBlockHtml), 9, 9);

    expect(aheadPictureUrls([inside, outside], insideRing, target)).toEqual([AHEAD_FIXTURES.pictureUrl]);
  });

  it('should give no url for live blocks or blocks spanning two columns', () => {
    const live = document.createElement('img');
    live.setAttribute('src', PARKING_FIXTURES.pictureSrc);
    document.body.appendChild(live);
    const spanning = blockOf(parkedPicture(PARKING_FIXTURES.pictureBlockHtml), insideFirst, insideLast);

    expect(aheadPictureUrls([blockOf(live, insideFirst, insideFirst), spanning], insideRing, target)).toEqual([]);
  });

  it('should remove duplicate urls and drop empty ones', () => {
    const first = blockOf(parkedPicture(PARKING_FIXTURES.pictureBlockHtml), insideFirst, insideFirst);
    const repeated = blockOf(parkedPicture(PARKING_FIXTURES.pictureBlockHtml), insideLast, insideLast);
    const empty = blockOf(parkedPicture(AHEAD_FIXTURES.emptyPictureBlockHtml), insideFirst, insideFirst);

    expect(aheadPictureUrls([first, repeated, empty], insideRing, target)).toEqual([AHEAD_FIXTURES.pictureUrl]);
  });
});
