import { lastSpreadPageOf } from '../../domain/utils/page-balance.utils';

export function alignScrollToPage(host: HTMLElement, totalCols: number, isDesktop: boolean): void {
  const pageWidth = host.clientWidth;
  if (pageWidth <= 0 || host.scrollLeft <= 0 || typeof host.scrollTo !== 'function') return;
  const maxScroll = Math.max(0, (lastSpreadPageOf(totalCols, isDesktop) - 1) * (isDesktop ? pageWidth / 2 : pageWidth));
  const snapped = Math.min(maxScroll, Math.round(host.scrollLeft / pageWidth) * pageWidth);
  if (Math.abs(host.scrollLeft - snapped) > 1) host.scrollTo({ left: snapped, behavior: 'instant' });
}

export function scrollToAnchor(host: HTMLElement, anchorId: string): boolean {
  const targetElement = document.getElementById(anchorId);
  const viewportWidth = host.clientWidth;
  if (!targetElement || viewportWidth <= 0) return false;
  const targetScroll = Math.floor(targetElement.offsetLeft / viewportWidth) * viewportWidth;
  host.scrollTo({ left: targetScroll, behavior: 'instant' });
  return true;
}
