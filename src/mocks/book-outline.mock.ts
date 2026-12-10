import { PageType } from '../app/domain/models/page-type.enum';
import type { BookOutline } from '../app/domain/utils/book-outline.utils';

export const BOOK_OUTLINE: BookOutline = {
  order: ['', 'preface', 'chapter-one', 'chapter-two', 'exit'],
  types: new Map([
    ['', PageType.Home],
    ['preface', PageType.Chapter],
    ['chapter-one', PageType.Chapter],
    ['chapter-two', PageType.Chapter],
    ['exit', PageType.Exit]
  ])
};

export const BOOK_OUTLINE_COUNTS = {
  numbered: new Map([
    ['preface', 4],
    ['chapter-one', 6]
  ]),
  missingPreface: new Map([['chapter-one', 6]]),
  measured: new Map([
    ['preface', 4],
    ['chapter-one', 6],
    ['exit', 3]
  ])
} as const;

export const STORED_PAGE_COUNTS = {
  valid: { preface: 4, 'chapter-one': 6 },
  mixed: { preface: 4, zero: 0, negative: -2, text: '6', missing: null, notANumber: Number.NaN, nested: { pages: 3 } },
  damaged: [undefined, null, 'not json', 42, true, ['preface', 4]],
  cacheKey: 'desktop|1280x800',
  damagedStorage: ['{not json']
} as const;
