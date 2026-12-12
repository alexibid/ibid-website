import { DestroyRef, Directive, effect, inject, untracked } from '@angular/core';
import { outputToObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { debounceTime, merge } from 'rxjs';
import { BROWSER_ENVIRONMENT } from '../../application/tokens/browser.tokens';
import { viewportResizes } from './viewport-resizes';
import { PageAheadState } from '../../application/state/page-ahead.state';
import { PageWindowState } from '../../application/state/page-window.state';
import { isPageFragment, requestedPageOf } from '../../domain/utils/page-address.utils';
import { BookService } from '../../application/state/book.service';
import { ViewportState } from '../../application/state/viewport.state';
import { SiteFacade } from '../../application/facades/site.facade';
import { BookNavigationDirective } from './book-navigation.directive';
import { aheadPictureUrls } from './book-page-ahead';
import { type PageBlock, collectBlocks, columnStrideOf, firstPageOf, isSinglePage } from './book-page-blocks';
import { isParkable, park, release, unpark, whenImagesSettled } from './book-page-parking';

const REMEASURE_DEBOUNCE_MS = 150;

@Directive({
  selector: '[websiteBookPageWindow]'
})
export class BookPageWindowDirective {
  private readonly nav = inject(BookNavigationDirective);
  private readonly router = inject(Router);
  private readonly bookService = inject(BookService);
  private readonly viewport = inject(ViewportState);
  private readonly pageWindow = inject(PageWindowState);
  private readonly pageAhead = inject(PageAheadState);
  private readonly site = inject(SiteFacade);
  private readonly environment = inject(BROWSER_ENVIRONMENT);

  private blocks: readonly PageBlock[] = [];
  private armed = false;
  private anchor: HTMLElement | undefined;
  private arming: AbortController | undefined;

  constructor() {
    this.environment.runInBrowser(() => {
      outputToObservable(this.nav.pageMeasured)
        .pipe(takeUntilDestroyed())
        .subscribe(() => this.onMeasured());
      merge(viewportResizes(this.environment), this.site.textResized)
        .pipe(debounceTime(REMEASURE_DEBOUNCE_MS), takeUntilDestroyed())
        .subscribe(() => this.beginRemeasure());
      effect(() => {
        this.bookService.activeChapterSlug();
        untracked(() => this.disarm());
      });
      effect(() => {
        this.pageWindow.pages();
        this.pageWindow.ahead();
        this.bookService.isFlipping();
        untracked(() => this.reconcile());
      });
      inject(DestroyRef).onDestroy(() => {
        this.cancelArming();
        this.pageAhead.cancel();
      });
    });
  }

  private onMeasured(): void {
    this.cancelArming();
    this.releaseBlocks();
    this.reAnchor();
    const controller = new AbortController();
    this.arming = controller;
    void whenImagesSettled(this.liveImages(), controller.signal).then(() => {
      if (!controller.signal.aborted) this.arm();
    });
  }

  private beginRemeasure(): void {
    this.pageAhead.cancel();
    this.cancelArming();
    this.rememberAnchor();
    this.releaseBlocks();
  }

  private disarm(): void {
    this.pageAhead.cancel();
    this.cancelArming();
    this.releaseBlocks();
    this.anchor = undefined;
  }

  private cancelArming(): void {
    this.arming?.abort();
    this.arming = undefined;
  }

  private releaseBlocks(): void {
    this.blocks.forEach(block => release(block.element));
    this.blocks = [];
    this.armed = false;
  }

  private arm(): void {
    const host = this.nav.hostEl;
    this.blocks = collectBlocks(host, columnStrideOf(host, this.viewport.isDesktop()));
    this.armed = true;
    this.reconcile();
  }

  private reconcile(): void {
    if (!this.armed) return;
    if (this.blocks.some(block => !block.element.isConnected)) return this.recollect();
    const parkable = this.blocks.filter(isSinglePage);
    parkable.filter(block => this.isInWindow(block)).forEach(block => unpark(block.element));
    if (this.bookService.isFlipping()) return this.pageAhead.cancel();
    parkable
      .filter(block => !this.isInWindow(block) && isParkable(block.element))
      .forEach(block => park(block.element, block.height));
    this.requestAhead();
  }

  private requestAhead(): void {
    this.pageAhead.request(aheadPictureUrls(
      this.blocks,
      (first, last) => this.pageWindow.containsAhead(first, last),
      { widthPx: this.environment.viewportWidth(), pixelRatio: this.environment.devicePixelRatio() }
    ));
  }

  private recollect(): void {
    this.blocks.forEach(block => unpark(block.element));
    this.arm();
  }

  private isInWindow(block: PageBlock): boolean {
    return this.pageWindow.contains(block.first, block.last);
  }

  private rememberAnchor(): void {
    const currentPage = this.bookService.currentChapterPage();
    const live = this.blocks.find(block => block.last >= currentPage);
    if (live !== undefined) this.anchor = live.element;
  }

  private reAnchor(): void {
    const anchor = this.anchor;
    this.anchor = undefined;
    if (anchor === undefined || !anchor.isConnected || this.isAddressPending()) return;
    const host = this.nav.hostEl;
    const stride = columnStrideOf(host, this.viewport.isDesktop());
    const page = firstPageOf(host, anchor, stride);
    const spreadStart = this.viewport.isDesktop() && page % 2 === 0 ? page - 1 : page;
    host.scrollTo({ left: (spreadStart - 1) * stride, behavior: 'instant' });
    this.nav.updateCurrentPage();
  }

  private isAddressPending(): boolean {
    const fragment = this.router.parseUrl(this.router.url).fragment ?? '';
    return isPageFragment(fragment)
      && requestedPageOf(fragment) !== this.bookService.currentChapterPage();
  }

  private liveImages(): readonly HTMLImageElement[] {
    return Array.from(this.nav.hostEl.querySelectorAll('img'))
      .filter(image => getComputedStyle(image).display !== 'none' && image.loading !== 'lazy');
  }
}
