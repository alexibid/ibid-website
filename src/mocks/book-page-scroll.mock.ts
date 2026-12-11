export const BOOK_PAGE_SCROLL_FIXTURES = {
  pageWidth: 300,
  totalColumns: 6,
  lastPageOffset: 1500,
  betweenPagesOffset: 560
} as const;

export function createScrollableHost(columns: number, scrollLeft: number): HTMLElement {
  const { pageWidth } = BOOK_PAGE_SCROLL_FIXTURES;
  const host = document.createElement('div');
  host.style.cssText = `width:${pageWidth}px;height:50px;overflow-x:auto;overflow-y:hidden`;
  const strip = document.createElement('div');
  strip.style.width = `${pageWidth * columns}px`;
  strip.style.height = '10px';
  host.appendChild(strip);
  document.body.appendChild(host);
  host.scrollLeft = scrollLeft;
  return host;
}
