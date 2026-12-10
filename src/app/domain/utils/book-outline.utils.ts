import { PageType } from '../models/page-type.enum';
import { intToRoman } from './location.utils';

export interface BookOutline {
  readonly order: readonly string[];
  readonly types: ReadonlyMap<string, PageType>;
}

function isChapter(outline: BookOutline, slug: string): boolean {
  return outline.types.get(slug) === PageType.Chapter;
}

export function chapterIndexOf(outline: BookOutline, slug: string): number {
  let index = 0;
  for (const route of outline.order) {
    if (isChapter(outline, route)) index++;
    if (route === slug) return index;
  }
  return index;
}

export function chapterNumeralOf(outline: BookOutline, slug: string): string {
  if (!isChapter(outline, slug) || !outline.order.includes(slug)) return '';
  return intToRoman(chapterIndexOf(outline, slug));
}

export function startingPageOf(
  outline: BookOutline,
  numberedCounts: ReadonlyMap<string, number>,
  slug: string
): number {
  let startingPage = 1;
  for (const route of outline.order) {
    if (route === slug) break;
    if (!isChapter(outline, route)) continue;
    const count = numberedCounts.get(route);
    if (count === undefined) return 0;
    startingPage += count;
  }
  return startingPage;
}

export function totalPagesOf(outline: BookOutline, measuredCounts: ReadonlyMap<string, number>): number {
  return outline.order
    .filter((route) => isChapter(outline, route))
    .reduce((total, route) => total + (measuredCounts.get(route) || 1), 0);
}
