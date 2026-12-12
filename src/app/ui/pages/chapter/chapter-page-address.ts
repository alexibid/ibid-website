import { DestroyRef, effect, inject, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { ViewportState } from '../../../application/state/viewport.state';
import { BROWSER_ENVIRONMENT } from '../../../application/tokens/browser.tokens';
import { PageType } from '../../../domain/models/page-type.enum';
import {
  isPageFragment, nearestPageOf, pageFragmentOf, requestedPageOf
} from '../../../domain/utils/page-address.utils';
import { BookService } from '../../../application/state/book.service';
import { carriedNavigationState } from '../../directives/book-page-fragment';
import type { BookNavigationDirective } from '../../directives/book-navigation.directive';

export class ChapterPageAddress {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly bookService = inject(BookService);
  private readonly viewport = inject(ViewportState);
  private readonly destroyRef = inject(DestroyRef);
  private readonly environment = inject(BROWSER_ENVIRONMENT);

  private pending = 0;
  private landedPage = 1;
  private shown = '';
  private settledSlug = '';

  constructor(private readonly nav: BookNavigationDirective) {}

  public start(): void {
    this.environment.runInBrowser(() => {
      this.route.fragment
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(fragment => this.onFragment(fragment ?? ''));
      effect(() => {
        const page = this.bookService.currentChapterPage();
        untracked(() => this.writeAddress(page));
      });
      effect(() => {
        if (this.bookService.isFlipping()) untracked(() => { this.pending = 0; });
      });
    });
  }

  public isPending(): boolean {
    return this.pending > 0;
  }

  public land(totalPages: number): void {
    const bounds = { total: totalPages, isDesktop: this.viewport.isDesktop() };
    this.landedPage = nearestPageOf(this.pending, bounds);
    const hostEl = this.nav.hostEl;
    const columnWidth = hostEl.clientWidth / (bounds.isDesktop ? 2 : 1);
    hostEl.scrollTo({ left: (this.landedPage - 1) * columnWidth, behavior: 'instant' });
    this.nav.updateCurrentPage();
  }

  public settle(): void {
    this.pending = 0;
    this.settledSlug = this.nav.currentSlug;
    this.shown = pageFragmentOf(this.landedPage);
    if (this.routerFragment() !== this.shown) this.replaceAddress(this.shown);
  }

  private onFragment(fragment: string): void {
    if (!isPageFragment(fragment) || fragment === this.shown) return;
    this.pending = requestedPageOf(fragment);
    if (this.settledSlug !== this.nav.currentSlug) return;
    this.land(this.bookService.getChapterPages(this.nav.currentSlug));
    this.settle();
  }

  private writeAddress(page: number): void {
    if (this.bookService.activeChapterSlug() !== this.nav.currentSlug) return;
    const fragment = pageFragmentOf(page);
    const isChapter = this.bookService.activePageType() === PageType.Chapter;
    if (!isChapter || this.isPending() || fragment === this.shown) return;
    const isUserTurn = this.bookService.isFlipping() && isPageFragment(this.shown);
    this.shown = fragment;
    this.navigateTo(fragment, !isUserTurn);
  }

  private replaceAddress(fragment: string): void {
    this.navigateTo(fragment, true);
  }

  private navigateTo(fragment: string, replaceUrl: boolean): void {
    void this.router.navigate([], {
      relativeTo: this.route, fragment, replaceUrl, queryParamsHandling: 'preserve',
      state: carriedNavigationState(this.router)
    });
  }

  private routerFragment(): string {
    return this.router.parseUrl(this.router.url).fragment ?? '';
  }
}
