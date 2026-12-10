import type { EstimateOptions } from '../../domain/models/book-layout.model';
import { BookService } from './book.service';
import { buildPaginationViewportKey } from '../../infrastructure/services/book-layout-measure';
import { readStoredPageCounts, writeStoredPageCounts } from '../../infrastructure/services/page-count-storage';
import { RoutingService } from '../../infrastructure/services/routing.service';
import { PageType } from '../../domain/models/page-type.enum';
import { type CmsRouteData } from '../../domain/models/cms.interface';
import type {
  ContentReadRepository, ContentRequestOptions
} from '../../domain/repositories/content.repository';
import { afterPageLoadIdle } from './page-idle';

export type BookPaginationDeps = {
  readonly bookService: BookService; readonly routingService: RoutingService;
  readonly contentRepo: ContentReadRepository; readonly isDesktop: boolean;
};

export type ChapterEstimator = (host: HTMLElement, page: CmsRouteData, options: EstimateOptions) => number | Promise<number>;

const chapterCountCache = new Map<string, Map<string, number>>();
const domMeasuredKeys = new Set<string>();
let syncEpoch = 0;
let inFlightKey = '';
let inFlightPromise: Promise<void> | undefined;
const BACKGROUND_REQUEST: ContentRequestOptions = { priority: 'low' };

function listChapterSlugs(deps: BookPaginationDeps): readonly string[] {
  return deps.bookService.dynamicRouteOrder().filter(slug => deps.routingService.hasPage(slug, PageType.Chapter));
}

function buildChapterViewportKey(host: HTMLElement, deps: BookPaginationDeps, slugs: readonly string[]): string {
  const signature = slugs.map(slug => {
    const page = deps.routingService.getPage(slug);
    return `${slug}:${page.pageId}:${page.title.length}:${page.content.length}`;
  }).join('|');
  return buildPaginationViewportKey(host, { isDesktop: deps.isDesktop, signature });
}

type ChapterPageEntry = { readonly slug: string; readonly page: CmsRouteData };

function isChapterPageEntry(entry: ChapterPageEntry | undefined): entry is ChapterPageEntry {
  return entry !== undefined;
}

async function loadChapterPage(slug: string, deps: BookPaginationDeps): Promise<ChapterPageEntry> {
  const basePage = deps.routingService.getPage(slug);
  if (basePage.content !== '') return { slug, page: basePage };
  const fullPage = await deps.contentRepo.getPage(basePage.pageId, BACKGROUND_REQUEST);
  return { slug, page: { ...basePage, title: fullPage.title || basePage.title, content: fullPage.content } };
}

async function loadChapterPages(slugs: readonly string[], deps: BookPaginationDeps): Promise<readonly ChapterPageEntry[]> {
  await afterPageLoadIdle();
  const entries = await Promise.all(slugs.map(slug => loadChapterPage(slug, deps).catch(() => undefined)));
  return entries.filter(isChapterPageEntry);
}

function scheduleFontResync(host: HTMLElement, deps: BookPaginationDeps, context: { readonly epoch: number; readonly estimate: ChapterEstimator }): void {
  if (!document.fonts || document.fonts.status === 'loaded') return;
  void document.fonts.ready.then(() => {
    if (context.epoch === syncEpoch && host.isConnected && document.fonts.status === 'loaded') {
      void syncAllChapterPageCounts(host, deps, context.estimate);
    }
  });
}

export async function syncAllChapterPageCounts(host: HTMLElement, deps: BookPaginationDeps, estimate: ChapterEstimator): Promise<void> {
  const slugs = host.clientWidth > 0 && host.clientHeight > 0 ? listChapterSlugs(deps) : [];
  if (slugs.length === 0) return;
  const initialKey = buildChapterViewportKey(host, deps, slugs);
  const cached = chapterCountCache.get(initialKey) ?? readStoredPageCounts(initialKey);
  if (slugs.every(slug => cached.has(slug))) {
    chapterCountCache.set(initialKey, cached);
    slugs.forEach(slug => deps.bookService.setPageCount(slug, cached.get(slug) ?? 1));
    return;
  }
  if (inFlightPromise && inFlightKey === initialKey) return inFlightPromise;
  const epoch = ++syncEpoch;
  inFlightKey = initialKey;
  inFlightPromise = runChapterSync(host, deps, estimate, { slugs, epoch }).finally(() => {
    if (epoch === syncEpoch) {
      inFlightKey = '';
      inFlightPromise = undefined;
    }
  });
  return inFlightPromise;
}

async function runChapterSync(
  host: HTMLElement,
  deps: BookPaginationDeps,
  estimate: ChapterEstimator,
  context: { readonly slugs: readonly string[]; readonly epoch: number }
): Promise<void> {
  const { slugs, epoch } = context;
  const pages = await loadChapterPages(slugs, deps);
  const fontsReady = document.fonts?.ready ?? Promise.resolve();
  await Promise.race([fontsReady, new Promise(resolve => setTimeout(resolve, 250))]);
  if (epoch !== syncEpoch) return;
  scheduleFontResync(host, deps, { epoch, estimate });
  const key = buildChapterViewportKey(host, deps, slugs);
  const nextCache = new Map<string, number>();
  const estimated = new Map<string, number>();
  const options: EstimateOptions = { isDesktop: deps.isDesktop };
  for (const { slug, page } of pages) {
    const measured = domMeasuredKeys.has(`${key}\0${slug}`);
    const count = measured ? deps.bookService.getChapterPages(slug) : await estimate(host, page, options);
    if (epoch !== syncEpoch) return;
    nextCache.set(slug, count);
    if (!measured) estimated.set(slug, count);
  }
  if (document.fonts && document.fonts.status !== 'loaded') return;
  estimated.forEach((count, slug) => deps.bookService.setPageCount(slug, count));
  chapterCountCache.set(key, nextCache);
  writeStoredPageCounts(key, nextCache);
}

export function recordMeasuredChapterPage(
  host: HTMLElement, deps: BookPaginationDeps, entry: { readonly slug: string; readonly totalCols: number }
): void {
  if (host.clientWidth <= 0 || host.clientHeight <= 0) return;
  const slugs = listChapterSlugs(deps);
  if (!slugs.includes(entry.slug)) return;
  const key = buildChapterViewportKey(host, deps, slugs);
  domMeasuredKeys.add(`${key}\0${entry.slug}`);
  const counts = chapterCountCache.get(key) ?? readStoredPageCounts(key);
  counts.set(entry.slug, entry.totalCols);
  chapterCountCache.set(key, counts);
  writeStoredPageCounts(key, counts);
}
