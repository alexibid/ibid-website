import type { BookMeasurerPort, EstimateContext } from '../../domain/ports/book-measurer.port';
import type { BrowserEnvironmentPort } from '../../domain/ports/browser-environment.port';
import { BookService } from './book.service';
import { readStoredPageCounts, writeStoredPageCounts } from '../../infrastructure/services/page-count-storage';
import { RoutingService } from '../../infrastructure/services/routing.service';
import { PageType } from '../../domain/models/page-type.enum';
import { type CmsRouteData } from '../../domain/models/cms.interface';
import type {
  ContentReadRepository, ContentRequestOptions
} from '../../domain/repositories/content.repository';
import { afterPageLoadIdle } from './page-idle';
import type { ChapterPageCountsState } from './chapter-page-counts.state';

export type BookPaginationDeps = {
  readonly bookService: BookService; readonly routingService: RoutingService;
  readonly contentRepo: ContentReadRepository; readonly counts: ChapterPageCountsState;
  readonly isDesktop: boolean; readonly measurer: BookMeasurerPort;
  readonly environment: BrowserEnvironmentPort;
};

export type ChapterEstimator = (host: HTMLElement, page: CmsRouteData, options: EstimateContext) => number | Promise<number>;

const BACKGROUND_REQUEST: ContentRequestOptions = { priority: 'low' };

function listChapterSlugs(deps: BookPaginationDeps): readonly string[] {
  return deps.bookService.dynamicRouteOrder().filter(slug => deps.routingService.hasPage(slug, PageType.Chapter));
}

function buildChapterViewportKey(host: HTMLElement, deps: BookPaginationDeps, slugs: readonly string[]): string {
  const signature = slugs.map(slug => {
    const page = deps.routingService.getPage(slug);
    return `${slug}:${page.pageId}:${page.title.length}:${page.content.length}`;
  }).join('|');
  return deps.measurer.buildPaginationViewportKey(host, { isDesktop: deps.isDesktop, signature });
}

type ChapterPageEntry = { readonly slug: string; readonly page: CmsRouteData };

async function loadChapterPage(slug: string, deps: BookPaginationDeps): Promise<ChapterPageEntry> {
  const basePage = deps.routingService.getPage(slug);
  if (basePage.content !== '') return { slug, page: basePage };
  const fullPage = await deps.contentRepo.getPage(basePage.pageId, BACKGROUND_REQUEST);
  return { slug, page: { ...basePage, title: fullPage.title || basePage.title, content: fullPage.content } };
}

async function loadChapterPages(slugs: readonly string[], deps: BookPaginationDeps): Promise<readonly ChapterPageEntry[]> {
  await afterPageLoadIdle(deps.environment);
  const loaded = await Promise.all(
    slugs.map(slug => loadChapterPage(slug, deps).then(entry => [entry], () => []))
  );
  return loaded.flatMap(entries => entries);
}

function scheduleFontResync(host: HTMLElement, deps: BookPaginationDeps, context: { readonly epoch: number; readonly estimate: ChapterEstimator }): void {
  if (deps.environment.fontsLoaded()) return;
  void deps.environment.whenFontsLoaded().then(() => {
    if (context.epoch === deps.counts.syncEpoch && host.isConnected && deps.environment.fontsLoaded()) {
      void syncAllChapterPageCounts(host, deps, context.estimate);
    }
  });
}

export async function syncAllChapterPageCounts(host: HTMLElement, deps: BookPaginationDeps, estimate: ChapterEstimator): Promise<void> {
  const slugs = host.clientWidth > 0 && host.clientHeight > 0 ? listChapterSlugs(deps) : [];
  if (slugs.length === 0) return;
  const initialKey = buildChapterViewportKey(host, deps, slugs);
  const cached = deps.counts.countsByViewportKey.get(initialKey) ?? readStoredPageCounts(initialKey);
  if (slugs.every(slug => cached.has(slug))) {
    deps.counts.countsByViewportKey.set(initialKey, cached);
    slugs.forEach(slug => deps.bookService.setPageCount(slug, cached.get(slug) ?? 1));
    return;
  }
  if (deps.counts.inFlightPromise && deps.counts.inFlightKey === initialKey) return deps.counts.inFlightPromise;
  const epoch = ++deps.counts.syncEpoch;
  deps.counts.inFlightKey = initialKey;
  deps.counts.inFlightPromise = runChapterSync(host, deps, estimate, { slugs, epoch }).finally(() => {
    if (epoch === deps.counts.syncEpoch) {
      deps.counts.inFlightKey = '';
      deps.counts.inFlightPromise = undefined;
    }
  });
  return deps.counts.inFlightPromise;
}

async function runChapterSync(
  host: HTMLElement,
  deps: BookPaginationDeps,
  estimate: ChapterEstimator,
  context: { readonly slugs: readonly string[]; readonly epoch: number }
): Promise<void> {
  const { slugs, epoch } = context;
  const pages = await loadChapterPages(slugs, deps);
  const fontsReady = deps.environment.whenFontsLoaded();
  await Promise.race([fontsReady, new Promise(resolve => setTimeout(resolve, 250))]);
  if (epoch !== deps.counts.syncEpoch) return;
  scheduleFontResync(host, deps, { epoch, estimate });
  const key = buildChapterViewportKey(host, deps, slugs);
  const nextCache = new Map<string, number>();
  const estimated = new Map<string, number>();
  const options: EstimateContext = { isDesktop: deps.isDesktop, measurer: deps.measurer };
  for (const { slug, page } of pages) {
    const measured = deps.counts.domMeasuredKeys.has(`${key}\0${slug}`);
    const count = measured ? deps.bookService.getChapterPages(slug) : await estimate(host, page, options);
    if (epoch !== deps.counts.syncEpoch) return;
    nextCache.set(slug, count);
    if (!measured) estimated.set(slug, count);
  }
  if (!deps.environment.fontsLoaded()) return;
  estimated.forEach((count, slug) => deps.bookService.setPageCount(slug, count));
  deps.counts.countsByViewportKey.set(key, nextCache);
  writeStoredPageCounts(key, nextCache);
}

export function recordMeasuredChapterPage(
  host: HTMLElement, deps: BookPaginationDeps, entry: { readonly slug: string; readonly totalCols: number }
): void {
  if (host.clientWidth <= 0 || host.clientHeight <= 0) return;
  const slugs = listChapterSlugs(deps);
  if (!slugs.includes(entry.slug)) return;
  const key = buildChapterViewportKey(host, deps, slugs);
  deps.counts.domMeasuredKeys.add(`${key}\0${entry.slug}`);
  const counts = deps.counts.countsByViewportKey.get(key) ?? readStoredPageCounts(key);
  counts.set(entry.slug, entry.totalCols);
  deps.counts.countsByViewportKey.set(key, counts);
  writeStoredPageCounts(key, counts);
}
