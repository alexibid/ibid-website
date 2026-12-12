import { lastSpreadPageOf } from '../../domain/utils/page-balance.utils';

type ScrollLayout = { readonly lastPage: number; readonly pageWidth: number; readonly stepWidth: number };

function snapScrollToLayout(host: HTMLElement, layout: ScrollLayout): void {
  if (layout.pageWidth <= 0 || host.scrollLeft <= 0 || typeof host.scrollTo !== 'function') return;
  const maxScroll = Math.max(0, (layout.lastPage - 1) * layout.stepWidth);
  const snapped = Math.min(maxScroll, Math.round(host.scrollLeft / layout.pageWidth) * layout.pageWidth);
  if (Math.abs(host.scrollLeft - snapped) > 1) host.scrollTo({ left: snapped, behavior: 'instant' });
}

export function alignScrollToSinglePage(host: HTMLElement, totalCols: number): void {
  const pageWidth = host.clientWidth;
  snapScrollToLayout(host, { lastPage: lastSpreadPageOf(totalCols, false), pageWidth, stepWidth: pageWidth });
}

export function alignScrollToSpread(host: HTMLElement, totalCols: number): void {
  const pageWidth = host.clientWidth;
  snapScrollToLayout(host, { lastPage: lastSpreadPageOf(totalCols, true), pageWidth, stepWidth: pageWidth / 2 });
}

export function scrollToLastPage(host: HTMLElement, totalCols: number, isDesktop: boolean): void {
  const pageWidth = host.clientWidth;
  if (pageWidth <= 0 || typeof host.scrollTo !== 'function') return;
  const stepWidth = isDesktop ? pageWidth / 2 : pageWidth;
  const lastPage = lastSpreadPageOf(totalCols, isDesktop);
  const maxScroll = Math.max(0, (lastPage - 1) * stepWidth);
  const targetLeft = Math.min(maxScroll, Math.max(0, host.scrollWidth - pageWidth));
  host.scrollTo({ left: targetLeft, behavior: 'instant' });
}

export function scrollToAnchor(host: HTMLElement, anchorId: string): boolean {
  const targetElement = document.getElementById(anchorId);
  const viewportWidth = host.clientWidth;
  if (!targetElement || viewportWidth <= 0) return false;
  const targetScroll = Math.floor(targetElement.offsetLeft / viewportWidth) * viewportWidth;
  host.scrollTo({ left: targetScroll, behavior: 'instant' });
  return true;
}
