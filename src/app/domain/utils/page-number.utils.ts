const PAGE_LABEL_DIGITS = 3;

export function formatStartingPage(page: number): string {
  return page > 0 ? ('' + page).slice(-PAGE_LABEL_DIGITS) : '';
}
