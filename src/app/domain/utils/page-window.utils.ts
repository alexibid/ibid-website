export const MAX_LOADED_PAGES = 4;

const EDGE_TOLERANCE = 1;

export interface PageWindowInput {
  readonly current: number;
  readonly total: number;
  readonly isDesktop: boolean;
  readonly direction: number;
}

export interface PageRange {
  readonly first: number;
  readonly last: number;
}

export function pageWindowOf(input: PageWindowInput): readonly number[] {
  if (input.total <= 0) return [];
  if (input.total <= MAX_LOADED_PAGES) return listPages(1, input.total);
  const range = clampedWindowRangeOf(input);
  return listPages(range.first, range.last);
}

export function pageAheadOf(input: PageWindowInput): readonly number[] {
  if (input.total <= MAX_LOADED_PAGES) return [];
  const range = clampedWindowRangeOf(input);
  const size = input.isDesktop ? 2 : 1;
  const before = [...listPages(Math.max(1, range.first - size), range.first - 1)].reverse();
  const after = listPages(range.last + 1, Math.min(input.total, range.last + size));
  return input.direction < 0 ? [...before, ...after] : [...after, ...before];
}

export function pageRangeOf(left: number, right: number, stride: number): PageRange {
  if (stride <= 0) return { first: 1, last: 1 };
  const first = Math.floor((left + EDGE_TOLERANCE) / stride) + 1;
  const last = Math.floor((right - EDGE_TOLERANCE) / stride) + 1;
  return { first: Math.max(1, first), last: Math.max(1, first, last) };
}

function clampedWindowRangeOf(input: PageWindowInput): PageRange {
  const range = input.isDesktop ? spreadRangeOf(input.current) : singleRangeOf(input);
  return { first: Math.max(1, range.first), last: Math.min(input.total, range.last) };
}

function spreadRangeOf(current: number): PageRange {
  const spreadStart = current % 2 === 0 ? current - 1 : current;
  return { first: spreadStart - 1, last: spreadStart + 2 };
}

function singleRangeOf(input: PageWindowInput): PageRange {
  const isTurningBack = input.direction < 0;
  return {
    first: input.current - (isTurningBack ? 2 : 1),
    last: input.current + (isTurningBack ? 1 : 2)
  };
}

function listPages(first: number, last: number): readonly number[] {
  return Array.from({ length: Math.max(0, last - first + 1) }, (_, offset) => first + offset);
}
