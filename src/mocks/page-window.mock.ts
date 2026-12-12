import type { PageWindowInput } from '../app/domain/utils/page-window.utils';

function windowInput(
  current: number,
  total: number,
  isDesktop: boolean,
  direction: number
): PageWindowInput {
  return { current, total, isDesktop, direction };
}

export const PAGE_WINDOW_ROWS = [
  { label: 'a phone turning forward in the middle', input: windowInput(5, 12, false, 1), pages: [4, 5, 6, 7] },
  { label: 'a phone turning back in the middle', input: windowInput(5, 12, false, -1), pages: [3, 4, 5, 6] },
  { label: 'a phone on the first page', input: windowInput(1, 12, false, 1), pages: [1, 2, 3] },
  { label: 'a phone on the last page', input: windowInput(12, 12, false, 1), pages: [11, 12] },
  { label: 'a desktop spread starting on an odd page', input: windowInput(5, 12, true, 1), pages: [4, 5, 6, 7] },
  { label: 'a desktop spread whose right page is current', input: windowInput(6, 12, true, 1), pages: [4, 5, 6, 7] },
  { label: 'a desktop on the first spread', input: windowInput(1, 12, true, 1), pages: [1, 2, 3] },
  { label: 'a desktop on the last spread', input: windowInput(11, 12, true, 1), pages: [10, 11, 12] },
  { label: 'a chapter with four pages', input: windowInput(3, 4, false, 1), pages: [1, 2, 3, 4] },
  { label: 'a chapter with one page', input: windowInput(1, 1, true, 1), pages: [1] },
  { label: 'a chapter without pages', input: windowInput(1, 0, false, 1), pages: [] },
  { label: 'a chapter with a negative page count', input: windowInput(1, -3, true, 1), pages: [] }
] as const;

export const PAGE_RESIZE_ROWS = [
  { label: 'the first page', current: 1, total: 12, direction: 1 },
  { label: 'an even page in the middle', current: 6, total: 12, direction: 1 },
  { label: 'an odd page in the middle turning back', current: 7, total: 12, direction: -1 },
  { label: 'the last page', current: 12, total: 12, direction: 1 }
] as const;

export const PAGE_DOUBLE_TURN_ROWS = [
  {
    label: 'two quick turns forward on a phone',
    turns: [windowInput(6, 12, false, 1), windowInput(7, 12, false, 1)],
    pages: [6, 7, 8, 9]
  },
  {
    label: 'two quick turns back on a phone',
    turns: [windowInput(4, 12, false, -1), windowInput(3, 12, false, -1)],
    pages: [1, 2, 3, 4]
  },
  {
    label: 'a turn forward then straight back on a phone',
    turns: [windowInput(6, 12, false, 1), windowInput(5, 12, false, -1)],
    pages: [3, 4, 5, 6]
  },
  {
    label: 'two quick spreads forward on a desktop',
    turns: [windowInput(7, 12, true, 1), windowInput(9, 12, true, 1)],
    pages: [8, 9, 10, 11]
  },
  {
    label: 'a spread forward then straight back on a desktop',
    turns: [windowInput(7, 12, true, 1), windowInput(5, 12, true, -1)],
    pages: [4, 5, 6, 7]
  }
] as const;

export const PAGE_AHEAD_ROWS = [
  { label: 'a phone turning forward', input: windowInput(5, 12, false, 1), pages: [8, 3] },
  { label: 'a phone turning back', input: windowInput(5, 12, false, -1), pages: [2, 7] },
  { label: 'a desktop turning forward', input: windowInput(5, 12, true, 1), pages: [8, 9, 3, 2] },
  { label: 'a desktop on the first spread', input: windowInput(1, 12, true, 1), pages: [4, 5] },
  { label: 'a desktop on the last spread', input: windowInput(11, 12, true, 1), pages: [9, 8] },
  { label: 'a chapter with four pages', input: windowInput(2, 4, false, 1), pages: [] },
  { label: 'a chapter without pages', input: windowInput(1, 0, false, 1), pages: [] }
] as const;

export const PAGE_RANGE_ROWS = [
  { label: 'a block inside the first column', left: 0, right: 100, stride: 100, range: { first: 1, last: 1 } },
  { label: 'a block inside the third column', left: 200, right: 290, stride: 100, range: { first: 3, last: 3 } },
  { label: 'a block spanning two columns', left: 50, right: 150, stride: 100, range: { first: 1, last: 2 } },
  { label: 'a block without a column width', left: 50, right: 150, stride: 0, range: { first: 1, last: 1 } }
] as const;

export const PAGE_BALANCE_ROWS = [
  { label: 'an odd desktop chapter', columns: 5, isDesktop: true, needsBlank: true, evened: 6, lastSpread: 5 },
  { label: 'an even desktop chapter', columns: 6, isDesktop: true, needsBlank: false, evened: 6, lastSpread: 5 },
  { label: 'an odd phone chapter', columns: 5, isDesktop: false, needsBlank: false, evened: 5, lastSpread: 5 },
  { label: 'an even phone chapter', columns: 6, isDesktop: false, needsBlank: false, evened: 6, lastSpread: 6 },
  { label: 'an empty desktop chapter', columns: 0, isDesktop: true, needsBlank: false, evened: 0, lastSpread: 1 }
] as const;

export const BLANK_PAGE_BALANCE_ROWS = [
  { label: 'an odd desktop chapter without a blank page', totalCols: 5, hasBlankPage: false, isDesktop: true, outOfBalance: true },
  { label: 'an odd desktop chapter that already has its blank page', totalCols: 6, hasBlankPage: true, isDesktop: true, outOfBalance: false },
  { label: 'an even desktop chapter that still has a blank page', totalCols: 5, hasBlankPage: true, isDesktop: true, outOfBalance: true },
  { label: 'an even desktop chapter without a blank page', totalCols: 6, hasBlankPage: false, isDesktop: true, outOfBalance: false },
  { label: 'an odd phone chapter', totalCols: 5, hasBlankPage: false, isDesktop: false, outOfBalance: false }
] as const;

export const PICTURE_SOURCE_ROWS = [
  {
    label: 'width descriptors on a wide screen',
    sources: { src: '/a.webp', srcset: '/a-400.webp 400w, /a-800.webp 800w, /a-1600.webp 1600w' },
    target: { widthPx: 500, pixelRatio: 1 },
    url: '/a-800.webp'
  },
  {
    label: 'width descriptors larger than any candidate',
    sources: { src: '/a.webp', srcset: '/a-400.webp 400w, /a-800.webp 800w' },
    target: { widthPx: 800, pixelRatio: 2 },
    url: '/a-800.webp'
  },
  {
    label: 'density descriptors',
    sources: { src: '/a.webp', srcset: '/a.webp 1x, /a-2x.webp 2x, /a-4x.webp 4x' },
    target: { widthPx: 300, pixelRatio: 3 },
    url: '/a-4x.webp'
  },
  {
    label: 'no srcset',
    sources: { src: '/only.webp', srcset: '' },
    target: { widthPx: 300, pixelRatio: 1 },
    url: '/only.webp'
  },
  {
    label: 'a srcset that cannot be read',
    sources: { src: '/fallback.webp', srcset: 'nonsense ???' },
    target: { widthPx: 300, pixelRatio: 1 },
    url: '/fallback.webp'
  }
] as const;
