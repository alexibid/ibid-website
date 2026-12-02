export const PAGE_FRAGMENT_PREFIX = 'page-';

const PAGE_FRAGMENT_PATTERN = /^page-(\d+)$/;

export interface PageBounds {
  readonly total: number;
  readonly isDesktop: boolean;
}

export function isPageFragment(fragment: string): boolean {
  return PAGE_FRAGMENT_PATTERN.test(fragment);
}

export function pageFragmentOf(page: number): string {
  return `${PAGE_FRAGMENT_PREFIX}${page}`;
}

export function requestedPageOf(fragment: string): number {
  const digits = PAGE_FRAGMENT_PATTERN.exec(fragment)?.[1] ?? '';
  const page = Number.parseInt(digits, 10);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

export function nearestPageOf(requested: number, bounds: PageBounds): number {
  const clamped = Math.min(Math.max(1, requested), Math.max(1, bounds.total));
  return bounds.isDesktop && clamped % 2 === 0 ? clamped - 1 : clamped;
}
