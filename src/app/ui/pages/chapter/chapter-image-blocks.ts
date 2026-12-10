import { classifyPictureShape } from '../../../domain/utils/picture-shape.utils';
import type { FlowBlock } from '../../../domain/utils/column-count.utils';
import type { LayoutMetrics } from '../../../domain/models/book-layout.model';
import { readImageDimensions } from './offline-pictures';

const LANDSCAPE_A_MARGIN = 24;
const LANDSCAPE_B_MARGIN = 32;

function isHiddenFormFactor(element: Element, metrics: LayoutMetrics): boolean {
  const hiddenOnDesktop = element.classList.contains('img-feature--mobile') && metrics.isDesktop;
  const hiddenOnPhone = element.classList.contains('img-feature--desktop') && !metrics.isDesktop;
  return hiddenOnDesktop || hiddenOnPhone;
}

function readViewportShare(element: Element, metrics: LayoutMetrics): number {
  if (element.classList.contains('img-landscape-a')) return metrics.isDesktop ? 0.55 : 0.5;
  if (element.classList.contains('img-landscape-b')) return metrics.isDesktop ? 0.7 : 0.65;
  return 0.75;
}

function readVerticalMargins(element: Element, metrics: LayoutMetrics): { readonly top: number; readonly bottom: number } {
  if (element.classList.contains('img-landscape-a')) return { top: LANDSCAPE_A_MARGIN, bottom: LANDSCAPE_A_MARGIN };
  if (element.classList.contains('img-landscape-b')) return { top: LANDSCAPE_B_MARGIN, bottom: LANDSCAPE_B_MARGIN };
  return { top: 0, bottom: metrics.rootFontSize };
}

function readContainedHeight(element: Element, metrics: LayoutMetrics): number {
  const cap = readViewportShare(element, metrics) * metrics.viewportHeight;
  const size = readImageDimensions(element);
  if (classifyPictureShape(size) === 'unknown') return cap;
  return Math.min(cap, (metrics.columnWidth * size.height) / size.width);
}

export function createImageBlocks(element: Element, metrics: LayoutMetrics): readonly FlowBlock[] {
  if (isHiddenFormFactor(element, metrics)) return [];
  if (element.classList.contains('img-feature')) {
    return [{ marginTop: 0, height: metrics.columnHeight, marginBottom: 0, fullColumn: true }];
  }
  const margins = readVerticalMargins(element, metrics);
  return [{ marginTop: margins.top, height: readContainedHeight(element, metrics), marginBottom: margins.bottom }];
}
