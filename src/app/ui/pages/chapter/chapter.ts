import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { BookFacade } from '../../../application/facades/book.facade';
import { type BookPaginationDeps, StateService } from '../../../application/state/state.service';
import type { CmsPageMetadata, CmsRouteData } from '../../../domain/models/cms.interface';
import { PageType } from '../../../domain/models/page-type.enum';
import { evenedColumns } from '../../../domain/utils/page-balance.utils';
import { isRecord, toPageType } from '../../../domain/models/static-routes.model';
import { BookService, type EstimateOptions, countColumnPages } from '../../../infrastructure/services/book.service';
import { I18nService } from '../../../infrastructure/services/i18n.service';
import { RoutingService } from '../../../infrastructure/services/routing.service';
import { CONTENT_READ_REPOSITORY } from '../../../infrastructure/tokens/content-repository.token';
import { BookNavigationDirective, BookPageWindowDirective } from '../../directives/book-directives';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { SafeHtmlPipe } from '../../pipes/safe-html.pipe';
import { PicturePreviewsDirective } from '../../directives/picture-previews.directive';
import { ChapterPageAddress } from './chapter-page-address';
import { prependProbeCover, splitChapterCover } from './chapter-cover';
import { buildFallbackBlocks } from './chapter-fallback-blocks';
import { parseWithoutPictureFiles } from './offline-pictures';

function createChapterProbe(host: HTMLElement): HTMLElement {
  const bounds = host.getBoundingClientRect();
  const [probeWidth, probeHeight] = [bounds.width > 0 ? bounds.width : host.clientWidth, bounds.height > 0 ? bounds.height : host.clientHeight];
  const probe = document.createElement('div');
  probe.className = 'book-page';
  probe.style.cssText = `position:absolute;top:0;left:0;width:${probeWidth}px;height:${probeHeight}px;visibility:hidden;pointer-events:none;z-index:-1;`;
  return probe;
}

function populateProbeContent(probe: HTMLElement, host: HTMLElement, page: CmsRouteData): void {
  const [header, numberElement, titleElement, body] = ['header', 'div', 'h1', 'article'].map(tag => document.createElement(tag));
  [header.className, numberElement.className, titleElement.className, body.className] = ['page-header', 'page-number', 'page-title', 'page-body drop-cap'];
  const locationLabel = page.metadata?.location ?? page.location ?? '';
  const chapterPrefix = host.querySelector('.page-number')?.textContent?.trim().split(/\s+/)[0] || 'Chapter';
  const parts = splitChapterCover(page.content);
  [numberElement.textContent, titleElement.textContent] = [locationLabel ? `${chapterPrefix} ${locationLabel}` : '', page.title];
  body.append(parseWithoutPictureFiles(parts.body));
  header.append(numberElement, titleElement);
  probe.append(header, body);
  prependProbeCover(probe, parts.cover);
}

function afterNextRendering(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
}

async function measureChapterWithDom(host: HTMLElement, page: CmsRouteData, options: EstimateOptions): Promise<number> {
  const parent = host.parentElement;
  if (!parent || host.clientWidth <= 0 || host.clientHeight <= 0) return 0;
  const hostStyles = getComputedStyle(host);
  if (hostStyles.columnCount === 'auto' && !(parseFloat(hostStyles.columnWidth) > 0)) return 0;
  const probe = createChapterProbe(host);
  const columnWidth = options.isDesktop ? host.clientWidth / 2 : host.clientWidth;
  populateProbeContent(probe, host, page);
  parent.appendChild(probe);
  try {
    await afterNextRendering();
    if (probe.scrollWidth <= 0 || columnWidth <= 0) return 0;
    return evenedColumns(Math.max(1, Math.round(probe.scrollWidth / columnWidth)), options.isDesktop);
  } finally {
    probe.remove();
  }
}

export async function estimateChapterPageCount(host: HTMLElement, page: CmsRouteData, options: EstimateOptions): Promise<number> {
  const measuredColumns = await measureChapterWithDom(host, page, options);
  if (measuredColumns > 0) return measuredColumns;
  const { blocks, columnHeight } = buildFallbackBlocks(host, page, options);
  return countColumnPages(blocks, { columnHeight, isDesktop: options.isDesktop });
}

function sameRouteData(a: CmsRouteData | null, b: CmsRouteData | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.pageId === b.pageId && a.title === b.title && a.lang === b.lang
    && a.type === b.type && a.content === b.content && a.location === b.location
    && a.metadata?.location === b.metadata?.location;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush, selector: 'website-chapter',
  imports: [TranslatePipe, SafeHtmlPipe, PicturePreviewsDirective], templateUrl: './chapter.html',
  hostDirectives: [{ directive: BookNavigationDirective, outputs: ['pageMeasured'] }, BookPageWindowDirective],
  host: { class: 'book-page', '(pageMeasured)': 'onPageMeasured($event)' }
})
export class Chapter implements OnInit {
  public readonly lang = input<string>();
  public readonly location = input<string>();
  public readonly title = input<string>();
  public readonly content = input<string>();
  public readonly pageId = input<string>();
  public readonly metadata = input<CmsPageMetadata>();
  public readonly type = input<string>();

  private readonly nav = inject(BookNavigationDirective);
  private readonly bookService = inject(BookService);
  private readonly bookFacade = inject(BookFacade);
  private readonly route = inject(ActivatedRoute);
  private readonly routingService = inject(RoutingService);
  private readonly contentRepo = inject(CONTENT_READ_REPOSITORY);
  public readonly stateService = inject(StateService);
  protected readonly ui = inject(I18nService).ui;

  private readonly routePageData = signal<CmsRouteData | null>(null, { equal: sameRouteData });
  private readonly basePageData = computed<CmsRouteData | null>(() => {
    const pageId = this.pageId() ?? '';
    const title = this.title() ?? '';
    const content = this.content() ?? '';
    if (!pageId && !title && !content) return this.routePageData();
    return {
      pageId, title, lang: this.lang() ?? '',
      type: toPageType(this.type(), PageType.Chapter), content,
      metadata: this.metadata() ?? { location: this.location() }, location: this.location()
    };
  }, { equal: sameRouteData });

  public readonly pageData = computed<CmsRouteData | null>(() => {
    const base = this.basePageData();
    const loaded = !base || base.content ? null : this.bookFacade.currentChapter();
    if (!base || !loaded || loaded.id !== base.pageId) return base;
    return {
      ...base, title: loaded.title || base.title, lang: loaded.lang || base.lang, type: loaded.type,
      content: loaded.content, metadata: loaded.metadata ?? base.metadata,
      location: loaded.metadata?.location ?? base.location
    };
  }, { equal: sameRouteData });

  protected readonly parts = computed(() => splitChapterCover(this.pageData()?.content ?? ''));
  protected readonly chapterNumeral = computed(() => {
    const slug = this.bookService.activeChapterSlug() || this.nav.currentSlug;
    return this.bookService.getChapterNumeral(slug) || this.pageData()?.metadata?.location || '';
  });

  protected readonly needsBlankPage = this.nav.needsBlankPage.asReadonly();
  private readonly address = new ChapterPageAddress(this.nav);
  private readonly destroyRef = inject(DestroyRef);
  private landsOnLastPage = false;
  private pendingAssets = 0;

  constructor() {
    this.address.start();
    this.bookService.navigationRequest
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => { this.landsOnLastPage = false; });

    effect(() => {
      const baseData = this.basePageData();
      if (baseData && !baseData.content && baseData.pageId) void this.bookFacade.loadChapter(baseData.pageId);
    });
    effect(() => {
      if (this.bookService.dynamicRouteOrder().length > 0 && this.stateService.isBrowser) {
        void this.stateService.syncAllChapterPageCounts(this.nav.hostEl, this.paginationDeps(), estimateChapterPageCount);
      }
    });

    effect((onCleanup) => {
      const data = this.pageData();
      if (!data || !data.content || !this.stateService.isBrowser) return;
      untracked(() => {
        this.nav.resetBlankPage();
        this.landsOnLastPage = this.nav.isTurningBack();
      });
      const controller = new AbortController();
      const rafId = requestAnimationFrame(() => {
        if (controller.signal.aborted) return;
        if (!this.address.isPending()) this.scrollToStartOrLastPage();
        this.observeContentAssets(controller);
      });
      const timerId = setTimeout(() => {
        if (this.landsOnLastPage) this.scrollToLastPage();
        this.nav.measurePage();
      }, 100);
      onCleanup(() => {
        controller.abort();
        this.pendingAssets = 0;
        cancelAnimationFrame(rafId);
        clearTimeout(timerId);
      });
    });
  }

  ngOnInit(): void {
    this.route.data.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(data => this.applyRouteData(data));
  }

  protected onPageMeasured(totalColumns: number): void {
    const deps = this.paginationDeps();
    this.recordMeasuredColumns(deps, totalColumns);
    if (this.address.isPending()) {
      this.address.land(totalColumns);
      if (this.pendingAssets === 0) this.address.settle();
    }
    if (this.landsOnLastPage) {
      this.scrollToLastPage();
      if (this.pendingAssets === 0) this.landsOnLastPage = false;
    }
    void this.stateService.syncAllChapterPageCounts(this.nav.hostEl, deps, estimateChapterPageCount);
  }

  private recordMeasuredColumns(deps: BookPaginationDeps, totalColumns: number): void {
    const slug = this.nav.currentSlug;
    this.bookService.setMeasuredPageCount(slug, totalColumns);
    if (this.pendingAssets > 0) return;
    this.bookService.setPageCount(slug, totalColumns);
    this.stateService.recordMeasuredChapterPage(this.nav.hostEl, deps, { slug, totalCols: totalColumns });
  }

  private applyRouteData(value: unknown): void {
    if (!isRecord(value)) return this.routePageData.set(null);
    const readString = (key: string): string => (typeof value[key] === 'string' ? value[key] : '');
    const [pageId, title, content] = [readString('pageId'), readString('title'), readString('content')];
    if (!pageId && !title && !content) return this.routePageData.set(null);
    this.routePageData.set({
      pageId, title, lang: readString('lang'), type: toPageType(value['type'], PageType.Chapter),
      content, metadata: isRecord(value['metadata']) ? value['metadata'] : undefined,
      location: typeof value['location'] === 'string' ? value['location'] : undefined
    });
  }

  private paginationDeps(): BookPaginationDeps {
    return {
      bookService: this.bookService, routingService: this.routingService,
      contentRepo: this.contentRepo, isDesktop: this.stateService.isDesktop()
    };
  }

  private observeContentAssets(controller: AbortController): void {
    this.pendingAssets = 0;
    const handleAssetSettled = (): void => {
      this.pendingAssets = Math.max(0, this.pendingAssets - 1);
      this.nav.measurePage();
    };
    this.nav.hostEl.querySelectorAll('img').forEach(image => {
      if (getComputedStyle(image).display === 'none' || image.loading === 'lazy') return;
      if (image.complete) return;
      this.pendingAssets++;
      image.addEventListener('load', handleAssetSettled, { once: true, signal: controller.signal });
      image.addEventListener('error', handleAssetSettled, { once: true, signal: controller.signal });
    });
    if (document.fonts && document.fonts.status !== 'loaded') {
      this.pendingAssets++;
      void document.fonts.ready.then(() => { if (!controller.signal.aborted) handleAssetSettled(); });
    }
  }

  private scrollToStartOrLastPage(): void {
    if (this.landsOnLastPage) this.scrollToLastPage();
    else this.nav.scrollToStart();
  }

  private scrollToLastPage(): void {
    this.nav.hostEl.scrollTo({ left: this.nav.hostEl.scrollWidth, behavior: 'instant' });
    this.nav.updateCurrentPage();
  }
}
