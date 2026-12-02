import {
  PAGE_AHEAD_ROWS,
  PAGE_DOUBLE_TURN_ROWS,
  PAGE_RANGE_ROWS,
  PAGE_RESIZE_ROWS,
  PAGE_WINDOW_ROWS
} from '../../../mocks/page-window.mock';
import { MAX_LOADED_PAGES, pageAheadOf, pageRangeOf, pageWindowOf } from './page-window.utils';

describe('page window', () => {
  it.each(PAGE_WINDOW_ROWS)(
    'should load only the pages around the reader, at most four, for $label',
    ({ input, pages }) => {
      expect(pageWindowOf(input)).toEqual(pages);
      expect(pageWindowOf(input).length).toBeLessThanOrEqual(MAX_LOADED_PAGES);
    }
  );

  it.each(PAGE_RESIZE_ROWS)(
    'should keep the reader on the same page, with at most four pages loaded, when resizing across 768 pixels from $label',
    ({ current, total, direction }) => {
      [false, true].forEach(isDesktop => {
        const pages = pageWindowOf({ current, total, isDesktop, direction });

        expect(pages).toContain(current);
        expect(pages.length).toBeLessThanOrEqual(MAX_LOADED_PAGES);
      });
    }
  );

  it.each(PAGE_DOUBLE_TURN_ROWS)(
    'should load a contiguous window of at most four pages after two quick turns, following the last direction, for $label',
    ({ turns, pages }) => {
      const loaded = turns.map(turn => pageWindowOf(turn));
      const last = loaded[loaded.length - 1];

      expect(last).toEqual(pages);
      loaded.forEach((window, index) => {
        expect(window).toContain(turns[index].current);
        expect(window.length).toBeLessThanOrEqual(MAX_LOADED_PAGES);
        expect(window).toEqual(Array.from({ length: window.length }, (_, offset) => window[0] + offset));
      });
    }
  );

  it.each(PAGE_AHEAD_ROWS)(
    'should request ahead only the pages just outside the window, nearest first in the travel direction, for $label',
    ({ input, pages }) => {
      const window = pageWindowOf(input);

      expect(pageAheadOf(input)).toEqual(pages);
      pageAheadOf(input).forEach(page => expect(window).not.toContain(page));
    }
  );

  it.each(PAGE_RANGE_ROWS)(
    'should tell which pages a block touches for $label',
    ({ left, right, stride, range }) => {
      expect(pageRangeOf(left, right, stride)).toEqual(range);
    }
  );
});
