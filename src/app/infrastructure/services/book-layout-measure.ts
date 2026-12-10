import type { EstimateOptions, FeatureSides, LayoutMetrics } from '../../domain/models/book-layout.model';

function readTextScale(): number {
  return parseFloat(document.documentElement.style.getPropertyValue('--text-scale')) || 1;
}

export function buildPaginationViewportKey(
  host: HTMLElement,
  context: { readonly isDesktop: boolean; readonly signature: string }
): string {
  const fontState = document.fonts?.status === 'loaded' ? 'f1' : 'f0';
  const scale = readTextScale();
  const textState = scale === 1 ? fontState : `${fontState}x${scale}`;
  return `${host.clientWidth}x${host.clientHeight}:${context.isDesktop}:${textState}:${context.signature}`;
}

export function readLayoutMetrics(host: HTMLElement, options: EstimateOptions): LayoutMetrics {
  const { isDesktop } = options;
  const styles = getComputedStyle(host);
  const rootFontSize = (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) * readTextScale();
  const parsePixels = (rawValue: string, fallback: number): number => parseFloat(rawValue) || fallback;
  const [paddingLeft, paddingRight] = [parsePixels(styles.paddingLeft, 24), parsePixels(styles.paddingRight, 24)];
  const columnHeight = Math.max(1, host.clientHeight - parsePixels(styles.paddingTop, 24) - parsePixels(styles.paddingBottom, 24));
  const contentWidth = host.clientWidth - paddingLeft - paddingRight;
  const columnWidth = Math.max(1, isDesktop ? (contentWidth - parsePixels(styles.columnGap, 48)) / 2 : contentWidth);
  const gapRaw = styles.getPropertyValue('--book-heading-gap').trim();
  const readFont = (property: string, fallback: string): string => styles.getPropertyValue(property).trim() || fallback;
  const [bodyFamily, titleFont, serifFont] = [readFont('--font-body', "'Noto Rashi Hebrew', serif"), readFont('--font-title', "'Newsreader', serif"), readFont('--font-serif', "'Newsreader', serif")];
  return {
    columnWidth, columnHeight,
    viewportHeight: window.innerHeight || host.clientHeight, rootFontSize,
    lineHeight: parsePixels(styles.getPropertyValue('--book-line-height'), 1.1),
    headingGap: gapRaw.endsWith('rem') ? parseFloat(gapRaw) * rootFontSize : parsePixels(gapRaw, 0.5 * rootFontSize),
    isDesktop, bodyFont: { size: rootFontSize, weight: 400, family: bodyFamily, serif: serifFont },
    titleFontSpec: { size: 2.25 * rootFontSize, weight: 400, family: titleFont, serif: serifFont },
    titleFont, serifFont
  };
}

export function readFeatureSides(host: HTMLElement): FeatureSides {
  const page = host.getBoundingClientRect?.();
  const pictures = page ? [...host.querySelectorAll('.img-feature')] : [];
  const offsets = pictures
    .map((picture) => picture.getBoundingClientRect())
    .filter((box) => page && box.width > 0 && box.left >= page.left - 1 && box.left < page.right - 1)
    .map((box) => box.left - (page?.left ?? 0));
  const middle = (page?.width ?? 0) / 2;
  return { left: offsets.some((offset) => offset < middle - 1), right: offsets.some((offset) => offset >= middle - 1) };
}

export function readViewportWidth(): number {
  return typeof window === 'undefined' ? Number.POSITIVE_INFINITY : window.innerWidth;
}
