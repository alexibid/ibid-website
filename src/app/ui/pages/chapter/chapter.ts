import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, ViewEncapsulation, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { BookFacade } from '../../../application/facades/book.facade';
import { ViewportState } from '../../../application/state/viewport.state';
import { BROWSER_ENVIRONMENT } from '../../../application/tokens/browser.tokens';
import type { CmsPageMetadata, CmsRouteData } from '../../../domain/models/cms.interface';
import { PageType } from '../../../domain/models/page-type.enum';
import { evenedColumns } from '../../../domain/utils/page-balance.utils';
import { isRecord, toPageType } from '../../../domain/models/static-routes.model';
import { BookService } from '../../../application/state/book.service';
import type { EstimateOptions } from '../../../domain/models/book-layout.model';
import type { EstimateContext } from '../../../domain/ports/book-measurer.port';
import { countColumnPages } from '../../../domain/utils/column-count.utils';
import { SiteFacade } from '../../../application/facades/site.facade';
import { BookNavigationDirective, BookPageWindowDirective } from '../../directives/book-directives';
import { scrollToLastPage as scrollHostToLastPage } from '../../directives/book-page-scroll';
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
  if (parts.cover) {
    probe.classList.add('book-page--segmented');
    const flow = document.createElement('div');
    flow.className = 'book-page book-page--flow';
    flow.append(header, body);
    probe.append(flow);
    prependProbeCover(probe, parts.cover);
  } else {
    probe.append(header, body);
  }
}

function afterNextRendering(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
}

async function measureChapterWithDom(host: HTMLElement, page: CmsRouteData, options: EstimateOptions): Promise<number> {
  const parent = host.parentElement;
  if (!parent || host.clientWidth <= 0 || host.clientHeight <= 0) return 0;
  const hostStyles = getComputedStyle(host);
  const flowEl = host.querySelector('.book-page--flow');
  const flowStyles = flowEl ? getComputedStyle(flowEl) : hostStyles;
  if (flowStyles.columnCount === 'auto' && !(parseFloat(flowStyles.columnWidth) > 0)) return 0;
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

export async function estimateChapterPageCount(host: HTMLElement, page: CmsRouteData, options: EstimateContext): Promise<number> {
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
  encapsulation: ViewEncapsulation.None,
  imports: [TranslatePipe, SafeHtmlPipe, PicturePreviewsDirective], templateUrl: './chapter.html', styleUrl: './chapter.scss',
  hostDirectives: [{ directive: BookNavigationDirective, outputs: ['pageMeasured'] }, BookPageWindowDirective],
  host: { class: 'book-page', '[class.book-page--segmented]': '!!parts().cover', '(pageMeasured)': 'onPageMeasured($event)' }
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
  private readonly environment = inject(BROWSER_ENVIRONMENT);
  private readonly route = inject(ActivatedRoute);
  public readonly viewport = inject(ViewportState);
  protected readonly ui = inject(SiteFacade).ui;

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
      const order = this.bookService.dynamicRouteOrder();
      this.viewport.isDesktop();
      if (order.length > 0) {
        this.environment.runInBrowser(() => {
          void this.bookFacade.syncBookPagination(this.nav.hostEl, estimateChapterPageCount);
        });
      }
    });

    effect((onCleanup) => {
      const data = this.pageData();
      if (!data || !data.content) return;
      this.environment.runInBrowser(() => {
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
    });
  }

  ngOnInit(): void {
    this.route.data.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(data => this.applyRouteData(data));
  }

  protected onPageMeasured(totalColumns: number): void {
    this.recordMeasuredColumns(totalColumns);
    if (this.address.isPending()) {
      this.address.land(totalColumns);
      if (this.pendingAssets === 0) this.address.settle();
    }
    if (this.landsOnLastPage) {
      this.scrollToLastPage();
      if (this.pendingAssets === 0) this.landsOnLastPage = false;
    }
    void this.bookFacade.syncBookPagination(this.nav.hostEl, estimateChapterPageCount);
  }

  private recordMeasuredColumns(totalColumns: number): void {
    const slug = this.nav.currentSlug;
    this.bookService.setMeasuredPageCount(slug, totalColumns);
    if (this.pendingAssets > 0) return;
    this.bookService.setPageCount(slug, totalColumns);
    this.bookFacade.recordMeasuredChapterPage(this.nav.hostEl, { slug, totalCols: totalColumns });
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
    if (!this.environment.fontsLoaded()) {
      this.pendingAssets++;
      void this.environment.whenFontsLoaded().then(() => { if (!controller.signal.aborted) handleAssetSettled(); });
    }
  }

  private scrollToStartOrLastPage(): void {
    if (this.landsOnLastPage) this.scrollToLastPage();
    else this.nav.scrollToStart();
  }

  private scrollToLastPage(): void {
    const host = this.nav.hostEl;
    const totalCols = host.clientWidth > 0 ? Math.max(1, this.nav.columnsIn(host.scrollWidth)) : 1;
    scrollHostToLastPage(host, totalCols, this.viewport.isDesktop());
    this.nav.updateCurrentPage();
  }
}
