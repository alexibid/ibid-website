import { BOOK_OUTLINE, BOOK_OUTLINE_COUNTS } from '../../../mocks/book-outline.mock';
import { chapterIndexOf, chapterNumeralOf, startingPageOf, totalPagesOf } from './book-outline.utils';

describe('book outline', () => {
  it('should number chapters with roman numerals and leave the cover and the exit without one', () => {
    expect(['', 'preface', 'chapter-one', 'chapter-two'].map((slug) => chapterIndexOf(BOOK_OUTLINE, slug))).toEqual([
      0, 1, 2, 3
    ]);
    expect(['', 'preface', 'chapter-two', 'exit', 'unknown'].map((slug) => chapterNumeralOf(BOOK_OUTLINE, slug))).toEqual([
      '',
      'I',
      'III',
      '',
      ''
    ]);
  });

  it('should start each chapter after the pages of the chapters before it, and show no start until they are all counted', () => {
    expect(startingPageOf(BOOK_OUTLINE, BOOK_OUTLINE_COUNTS.numbered, 'preface')).toBe(1);
    expect(startingPageOf(BOOK_OUTLINE, BOOK_OUTLINE_COUNTS.numbered, 'chapter-two')).toBe(11);
    expect(startingPageOf(BOOK_OUTLINE, BOOK_OUTLINE_COUNTS.missingPreface, 'chapter-two')).toBe(0);
  });

  it('should total only chapter pages and count an unmeasured chapter as one page', () => {
    expect(totalPagesOf(BOOK_OUTLINE, BOOK_OUTLINE_COUNTS.measured)).toBe(11);
    expect(totalPagesOf(BOOK_OUTLINE, new Map())).toBe(3);
  });
});
