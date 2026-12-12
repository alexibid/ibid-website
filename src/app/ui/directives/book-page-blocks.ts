import { pageRangeOf } from '../../domain/utils/page-window.utils';

export interface PageBlock {
  readonly element: HTMLElement;
  readonly first: number;
  readonly last: number;
  readonly height: number;
}

export function collectBlocks(host: HTMLElement, stride: number): readonly PageBlock[] {
  if (stride <= 0) return [];
  const origin = columnOriginOf(host);
  return Array.from(host.querySelectorAll<HTMLElement>(':scope > .page-body > *, :scope > .book-page--flow > .page-body > *'))
    .flatMap(element => blockOf(element, origin, stride));
}

export function isSinglePage(block: PageBlock): boolean {
  return block.first === block.last;
}

export function columnStrideOf(host: HTMLElement, isDesktop: boolean): number {
  return host.clientWidth / (isDesktop ? 2 : 1);
}

function columnOriginOf(host: HTMLElement): number {
  const paddingLeft = Number.parseFloat(getComputedStyle(host).paddingLeft) || 0;
  return host.getBoundingClientRect().left - host.scrollLeft + paddingLeft;
}

function blockOf(element: HTMLElement, origin: number, stride: number): readonly PageBlock[] {
  const rects = Array.from(element.getClientRects());
  if (rects.length === 0) return [];
  const left = Math.min(...rects.map(rect => rect.left)) - origin;
  const right = Math.max(...rects.map(rect => rect.right)) - origin;
  const { first, last } = pageRangeOf(left, right, stride);
  return [{ element, first, last, height: element.getBoundingClientRect().height }];
}

export function firstPageOf(host: HTMLElement, element: HTMLElement, stride: number): number {
  return blockOf(element, columnOriginOf(host), stride)[0]?.first ?? 1;
}
