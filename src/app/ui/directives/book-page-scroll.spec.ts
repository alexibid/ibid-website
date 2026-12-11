import { alignScrollToSinglePage, alignScrollToSpread } from './book-page-scroll';
import { BOOK_PAGE_SCROLL_FIXTURES, createScrollableHost } from '../../../mocks/book-page-scroll.mock';

const { pageWidth, totalColumns, lastPageOffset, betweenPagesOffset } = BOOK_PAGE_SCROLL_FIXTURES;

describe('book page scroll alignment', () => {
  let host: HTMLElement;

  afterEach(() => {
    host.remove();
  });

  it('should snap to a whole page on a phone and keep the last page reachable', () => {
    host = createScrollableHost(totalColumns, lastPageOffset);
    alignScrollToSinglePage(host, totalColumns);
    expect(host.scrollLeft).toBe(lastPageOffset);

    host.scrollLeft = betweenPagesOffset;
    alignScrollToSinglePage(host, totalColumns);
    expect(host.scrollLeft).toBe(pageWidth * 2);
  });

  it('should stop at the last spread on desktop when the page count is even', () => {
    host = createScrollableHost(totalColumns, lastPageOffset);
    alignScrollToSpread(host, totalColumns);

    expect(host.scrollLeft).toBe((totalColumns - 2) * (pageWidth / 2));
  });
});
