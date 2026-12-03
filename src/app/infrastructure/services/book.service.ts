import { Injectable, signal, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Subject } from 'rxjs';
import { PageType } from '../../domain/models/page-type.enum';
import { isRecord } from '../../domain/models/static-routes.model';
import { countColumnPages, type FlowBlock } from '../../domain/utils/column-count.utils';
import { intToRoman } from '../../domain/utils/location.utils';

export { countColumnPages, type FlowBlock };

export type ImageDimensions = { readonly width: number; readonly height: number };
export type LineFontSpec = { readonly size: number; readonly weight: number; readonly family: string; readonly serif: string };
export type EstimateOptions = { readonly isDesktop: boolean };
export type LayoutMetrics = {
  readonly columnWidth: number; readonly columnHeight: number;
  readonly viewportHeight: number; readonly rootFontSize: number; readonly lineHeight: number;
  readonly headingGap: number; readonly isDesktop: boolean; readonly bodyFont: LineFontSpec;
  readonly titleFontSpec: LineFontSpec; readonly titleFont: string; readonly serifFont: string;
};
type LineWrapState = { lineCount: number; lineWidth: number; spaceWidth: number };

const wordWidthCache = new Map<string, number>();
let textCanvasContext: CanvasRenderingContext2D | null | undefined;

function measureTokenWidth(token: string, font: string, fontSize: number): number {
  const cacheKey = `${font}\0${token}`;
  const cachedWidth = wordWidthCache.get(cacheKey);
  if (cachedWidth !== undefined) return cachedWidth;
  if (textCanvasContext === undefined) textCanvasContext = document.createElement('canvas').getContext('2d');
  if (!textCanvasContext) return token.length * fontSize * 0.48;
  textCanvasContext.font = font;
  const width = textCanvasContext.measureText(token).width;
  wordWidthCache.set(cacheKey, width);
  return width;
}

function wrapTextTokens(
  text: string,
  font: string,
  context: { readonly maxWidth: number; readonly fontSize: number; readonly state: LineWrapState }
): void {
  const { maxWidth, fontSize, state } = context;
  for (const part of text.replace(/\s+/g, ' ').split(/(\s+|(?<=[-–—/]))/)) {
    if (!part) continue;
    if (part === ' ') {
      if (state.lineWidth > 0) state.spaceWidth = measureTokenWidth(' ', font, fontSize);
      continue;
    }
    const tokenWidth = measureTokenWidth(part, font, fontSize);
    if (state.lineWidth > 0 && state.lineWidth + state.spaceWidth + tokenWidth > maxWidth + 0.25) {
      state.lineCount += 1;
      state.lineWidth = tokenWidth;
      state.spaceWidth = 0;
    } else {
      state.lineWidth += state.spaceWidth + tokenWidth;
      state.spaceWidth = 0;
    }
  }
}

function walkFormattedText(
  node: Node,
  style: { readonly weight: number; readonly italic: boolean },
  context: { readonly maxWidth: number; readonly spec: LineFontSpec; readonly state: LineWrapState }
): void {
  const { spec, state } = context;
  if (node.nodeType === Node.TEXT_NODE && node.textContent) {
    const fontStyle = style.italic ? 'italic ' : '';
    const fontFamily = style.italic ? spec.serif : spec.family;
    const font = `${fontStyle}${style.weight} ${spec.size}px ${fontFamily}`;
    wrapTextTokens(node.textContent, font, { maxWidth: context.maxWidth, fontSize: spec.size, state });
  } else if (node instanceof Element && node.tagName === 'BR') {
    state.lineCount += 1;
    state.lineWidth = 0;
    state.spaceWidth = 0;
  } else if (node instanceof Element) {
    const weight = node.tagName === 'STRONG' || node.tagName === 'B' ? 700 : style.weight;
    const italic = style.italic || node.tagName === 'EM' || node.tagName === 'I';
    node.childNodes.forEach(child => walkFormattedText(child, { weight, italic }, context));
  }
}

export function measureTextLines(source: Node | string, maxWidth: number, spec: LineFontSpec): number {
  const state: LineWrapState = { lineCount: 1, lineWidth: 0, spaceWidth: 0 };
  if (typeof source === 'string') {
    const font = `italic ${spec.weight} ${spec.size}px ${spec.family}`;
    wrapTextTokens(source, font, { maxWidth, fontSize: spec.size, state });
    return state.lineCount;
  }
  walkFormattedText(source, { weight: spec.weight, italic: false }, { maxWidth, spec, state });
  return state.lineCount;
}

export function readStoredPageCounts(cacheKey: string): Map<string, number> {
  const counts = new Map<string, number>();
  try {
    const raw: unknown = JSON.parse(sessionStorage.getItem(`ibid-pages:${cacheKey}`) || 'null');
    if (isRecord(raw)) {
      Object.entries(raw).forEach(([slug, count]) => {
        if (typeof count === 'number' && count > 0) counts.set(slug, count);
      });
    }
  } catch {}
  return counts;
}

export function writeStoredPageCounts(cacheKey: string, counts: ReadonlyMap<string, number>): void {
  try {
    sessionStorage.setItem(`ibid-pages:${cacheKey}`, JSON.stringify(Object.fromEntries(counts)));
  } catch {}
}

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

export interface FeatureSides {
  readonly left: boolean;
  readonly right: boolean;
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

const DESKTOP_TURN_MS = 900;
const PHONE_TURN_MS = 580;
const PHONE_MIDDLE_OF_TURN_MS = 290;
const LEAF_FADED_IN_MS = 120;
const LEAF_LANDED_MS = 540;
const FIRST_DESKTOP_WIDTH = 768;

export function turnCoverDelayMs(direction: number): number {
  return direction === 1 ? LEAF_FADED_IN_MS : LEAF_LANDED_MS;
}

function turnTimingOf(direction: number): { readonly endMs: number; readonly revealMs: number } {
  const isPhone = typeof window !== 'undefined' && window.innerWidth < FIRST_DESKTOP_WIDTH;
  if (!isPhone) return { endMs: DESKTOP_TURN_MS, revealMs: DESKTOP_TURN_MS };
  return { endMs: PHONE_TURN_MS, revealMs: direction === 1 ? PHONE_MIDDLE_OF_TURN_MS : PHONE_TURN_MS };
}

@Injectable({
  providedIn: 'root'
})
export class BookService {
  private readonly chapterPageCounts = new Map<string, number>();
  private readonly numberedPageCounts = new Map<string, number>();
  private readonly routeTypes = new Map<string, PageType>();
  private flipTimer: ReturnType<typeof setTimeout> | undefined;
  private coverTimer: ReturnType<typeof setTimeout> | undefined;
  private revealTimer: ReturnType<typeof setTimeout> | undefined;

  public readonly pageCountsUpdated = signal<number>(0);
  public readonly activeChapterSlug = signal<string>('');
  public readonly activePageType = signal<PageType | null>(null);
  public readonly currentChapterPage = signal<number>(1);
  public readonly isFlipping = signal<boolean>(false);
  public readonly flipDirection = signal<number>(1);
  public readonly isContentCovered = signal<boolean>(false);
  public readonly featureSides = signal<FeatureSides>({ left: false, right: false });
  public readonly dynamicRouteOrder = signal<string[]>([]);
  public readonly routesMetadata = signal<{ slug: string; title: string; type: PageType }[]>([]);
  public readonly indexRevealRequested = signal<boolean>(false);

  public readonly navigationRequest = new Subject<number>();

  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  triggerFlip(direction: number): void {
    clearTimeout(this.flipTimer);
    this.flipDirection.set(direction);
    this.isFlipping.set(true);
    clearTimeout(this.coverTimer);
    this.isContentCovered.set(false);
    this.coverTimer = setTimeout(() => this.isContentCovered.set(true), turnCoverDelayMs(direction));
    const { endMs, revealMs } = turnTimingOf(direction);
    clearTimeout(this.revealTimer);
    this.revealTimer = setTimeout(() => this.isContentCovered.set(false), revealMs);
    this.flipTimer = setTimeout(() => {
      this.flipTimer = undefined;
      this.isFlipping.set(false);
    }, endMs);
  }

  setRouteOrder(routes: { slug: string; title: string; type: PageType }[]): void {
    const slugs = routes.map(route => route.slug);
    this.dynamicRouteOrder.set(slugs);
    this.routesMetadata.set(routes);

    this.routeTypes.clear();
    routes.forEach(route => this.routeTypes.set(route.slug, route.type));
  }

  setPageCount(slug: string, count: number): void {
    const isNewNumbering = this.numberedPageCounts.get(slug) !== count;
    this.numberedPageCounts.set(slug, count);
    if (!this.storeMeasuredCount(slug, count) && isNewNumbering) {
      this.pageCountsUpdated.update(value => value + 1);
    }
  }

  setMeasuredPageCount(slug: string, count: number): void {
    this.storeMeasuredCount(slug, count);
  }

  private storeMeasuredCount(slug: string, count: number): boolean {
    if (this.chapterPageCounts.get(slug) === count) return false;
    this.chapterPageCounts.set(slug, count);
    this.pageCountsUpdated.update(value => value + 1);
    return true;
  }

  getChapterPages(slug: string): number {
    this.pageCountsUpdated();
    return this.chapterPageCounts.get(slug) || 1;
  }

  getChapterIndex(slug: string): number {
    let index = 0;
    for (const route of this.dynamicRouteOrder()) {
      if (this.routeTypes.get(route) === PageType.Chapter) {
        index++;
      }
      if (route === slug) return index;
    }
    return index;
  }

  getChapterNumeral(slug: string): string {
    if (this.routeTypes.get(slug) !== PageType.Chapter) return '';
    let index = 0;
    for (const route of this.dynamicRouteOrder()) {
      if (this.routeTypes.get(route) === PageType.Chapter) {
        index++;
      }
      if (route === slug) return intToRoman(index);
    }
    return '';
  }

  getStartingPage(slug: string): number {
    this.pageCountsUpdated();
    let startingPage = 1;
    for (const route of this.dynamicRouteOrder()) {
      if (route === slug) break;
      if (this.routeTypes.get(route) !== PageType.Chapter) continue;
      const count = this.numberedPageCounts.get(route);
      if (count === undefined) return 0;
      startingPage += count;
    }
    return startingPage;
  }

  getTotalPages(): number {
    let total = 0;
    for (const route of this.dynamicRouteOrder()) {
      if (this.routeTypes.get(route) === PageType.Chapter) {
        total += this.getChapterPages(route);
      }
    }
    return total;
  }
}
