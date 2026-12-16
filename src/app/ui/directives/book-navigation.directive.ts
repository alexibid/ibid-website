import { AfterViewInit, DestroyRef, Directive, ElementRef, OnDestroy, OnInit, inject, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, ActivatedRoute, NavigationEnd } from '@angular/router';
import { BookService } from '../../application/state/book.service';
import { BOOK_MEASURER, BROWSER_ENVIRONMENT } from '../../application/tokens/browser.tokens';
import { turnCoverDelayMs, turnTimingOf } from '../../domain/utils/page-turn-timing.utils';
import { NavigationState } from '../../application/state/navigation.state';
import { ViewportState } from '../../application/state/viewport.state';
import { CoverMotionState } from '../../application/state/cover-motion.state';
import { merge } from 'rxjs';
import { viewportResizes } from './viewport-resizes';
import { SiteFacade } from '../../application/facades/site.facade';
import { debounceTime, filter } from 'rxjs/operators';
import { focusScrollTargetOf, keyDirectionOf, ownsPageKeys, ownsPointerGesture, snapFocusScrollTo } from './book-navigation-target';
import { isBlankPageOutOfBalance, lastSpreadPageOf } from '../../domain/utils/page-balance.utils';
import { anchorOf, isFragmentOnlyNavigation } from './book-page-fragment';
import { alignScrollToSinglePage, alignScrollToSpread, extendScrollToColumnEnd, releasedScrollWidth, scrollToAnchor } from './book-page-scroll';
import { BookFrontCover } from './book-front-cover';
import { BookBackCover } from './book-back-cover';

@Directive({
  selector: '[websiteBookNavigation]',
  host: {
    '(focusin)': 'onFocusIn($event)',
    '(window:keydown)': 'onKeyDown($event)',
    '(wheel)': 'onWheel($event)',
    '(touchstart)': 'onTouchStart($event)',
    '(touchmove)': 'onTouchMove($event)'
  }
})
export class BookNavigationDirective implements OnInit, AfterViewInit, OnDestroy {
  private readonly elRef = inject(ElementRef);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly bookService = inject(BookService);
  private readonly navigation = inject(NavigationState);
  private readonly viewport = inject(ViewportState);
  private readonly coverMotion = inject(CoverMotionState);
  private readonly site = inject(SiteFacade);
  private readonly environment = inject(BROWSER_ENVIRONMENT);
  private readonly measurer = inject(BOOK_MEASURER);
  private readonly coverHost = {
    element: this.hostEl,
    updateCurrentPage: () => this.updateCurrentPage(),
    lockUntilScrollSettles: () => this.lockUntilScrollSettles(),
    scrollToStart: () => this.scrollToStart()
  };
  private readonly frontCover = new BookFrontCover(this.coverHost);
  private readonly backCover = new BookBackCover(this.coverHost);

  public readonly pageMeasured = output<number>();
  public readonly needsBlankPage = signal<boolean>(false);

  private readonly destroyRef = inject(DestroyRef);

  private isScrolling = false;
  private turningBack = false;
  private lastTouchX = 0;
  private lastTouchY = 0;
  private anchorTarget = '';
  private scrollLockTimer: ReturnType<typeof setTimeout> | undefined;
  private anchorScrollTimer: ReturnType<typeof setTimeout> | undefined;
  private remeasureTimer: ReturnType<typeof setTimeout> | undefined;
  private pageSwapTimer: ReturnType<typeof setTimeout> | undefined;

  get hostEl(): HTMLElement { return this.elRef.nativeElement; }
  get hasFragment(): boolean { return this.anchorTarget.length > 0; }
  get currentSlug(): string { return this.navigation.resolveSlugFromUrl(this.router.url); }

  get nextSlug(): string | null {
    const link = this.navigation.nextLink();
    return link === null ? null : this.navigation.resolveSlugFromUrl(link);
  }

  get prevSlug(): string | null {
    const link = this.navigation.prevLink();
    return link === null ? null : this.navigation.resolveSlugFromUrl(link);
  }

  public ngOnInit(): void {
    this.route.fragment.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(fragment => {
      this.anchorTarget = anchorOf(fragment);
      if (this.anchorTarget) this.triggerScroll();
    });
    const isNavEnd = (event: unknown): event is NavigationEnd => event instanceof NavigationEnd;
    this.router.events.pipe(filter(isNavEnd), takeUntilDestroyed(this.destroyRef)).subscribe(() => this.onNavigationEnd());
    this.bookService.navigationRequest.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(direction => this.handleNavigation(direction));
    this.coverMotion.landed.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.frontCover.settleAfterLanding());
  }

  ngAfterViewInit(): void {
    this.environment.runInBrowser(() => {
      this.bookService.setActiveChapter(this.currentSlug);
      merge(viewportResizes(this.environment), this.site.textResized)
        .pipe(debounceTime(300), takeUntilDestroyed(this.destroyRef))
        .subscribe(() => this.measurePage());
    });
  }

  ngOnDestroy(): void {
    this.clearTimers();
  }

  private clearTimers(): void {
    clearTimeout(this.scrollLockTimer);
    clearTimeout(this.anchorScrollTimer);
    clearTimeout(this.remeasureTimer);
    clearTimeout(this.pageSwapTimer);
    this.backCover.cancel();
    this.navigation.cancelScheduledNavigation();
  }

  private onNavigationEnd(): void {
    if (isFragmentOnlyNavigation(this.router)) return;
    this.clearTimers();
    this.isScrolling = false;
    this.turningBack = this.readTurningBack();
    const slug = this.currentSlug;
    this.bookService.setActiveChapter(slug);
    if (this.turningBack) this.frontCover.keepOpenWhenEntering(slug);
    const total = this.bookService.getChapterPages(slug);
    const lastPage = lastSpreadPageOf(total, this.viewport.isDesktop());
    this.bookService.setCurrentPage(this.turningBack ? lastPage : 1);
  }

  public isTurningBack(): boolean { return this.turningBack || this.readTurningBack(); }

  private readTurningBack(): boolean {
    const current = typeof this.router.currentNavigation === 'function' ? this.router.currentNavigation() : null;
    const last = typeof this.router.lastSuccessfulNavigation === 'function' ? this.router.lastSuccessfulNavigation() : null;
    const navigation = current ?? last;
    return navigation?.trigger !== 'popstate' && navigation?.extras.state?.['turnDirection'] === -1;
  }

  onFocusIn(event: FocusEvent): void {
    if (this.navigation.isTransitioning()) return;
    const targetScroll = focusScrollTargetOf(this.hostEl, event.target, this.viewport.isDesktop());
    if (targetScroll === null) return;
    if (this.navigation.isCoverStage() && !this.coverMotion.isOpen() && targetScroll > 0) this.coverMotion.open();
    snapFocusScrollTo(this.hostEl, targetScroll, () => this.updateCurrentPage());
  }

  onKeyDown(event: KeyboardEvent): void {
    if (this.isScrolling || this.navigation.isTransitioning()) return;
    if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    if (ownsPageKeys(event)) return;
    const direction = keyDirectionOf(event.key);
    if (direction === 0) return;
    event.preventDefault();
    this.handleNavigation(direction);
  }

  onWheel(event: WheelEvent): void {
    if (this.isScrolling || this.navigation.isTransitioning()) return;
    if (ownsPointerGesture(event.target)) return;
    if (Math.abs(event.deltaY) > 30) this.handleNavigation(event.deltaY > 0 ? 1 : -1);
  }

  onTouchStart(event: TouchEvent): void {
    if (event.touches.length === 0) return;
    this.lastTouchX = event.touches[0].clientX;
    this.lastTouchY = event.touches[0].clientY;
  }

  onTouchMove(event: TouchEvent): void {
    if (this.isScrolling || this.navigation.isTransitioning()) return;
    if (event.touches.length === 0 || ownsPointerGesture(event.target)) return;
    const { clientX, clientY } = event.touches[0];
    const deltaX = this.lastTouchX - clientX;
    if (Math.abs(deltaX) > 30 && Math.abs(deltaX) > Math.abs(this.lastTouchY - clientY)) {
      this.handleNavigation(deltaX > 0 ? 1 : -1);
      this.lastTouchX = clientX;
      this.lastTouchY = clientY;
    }
  }

  public handleNavigation(direction: number): void {
    const hostElement = this.hostEl;
    if (!hostElement || this.isScrolling || this.navigation.isTransitioning()) return;
    if (this.coverMotion.isTurning()) return;
    if (!this.viewport.isDesktop() && this.bookService.isFlipping()) return;

    if (this.frontCover.isTurn(direction)) return this.frontCover.turn(direction);
    if (this.backCover.isTurn(direction)) return this.backCover.turn(direction);

    const isAtEnd = hostElement.scrollLeft + hostElement.clientWidth >= hostElement.scrollWidth - 10;
    const isAtStart = hostElement.scrollLeft <= 10;

    if (direction === 1 && isAtEnd && this.nextSlug !== null) {
      return this.scheduleRouteTransition(this.nextSlug, direction);
    }

    if (direction === -1 && isAtStart && this.bookService.currentChapterPage() > 1) return;

    if (direction === -1 && isAtStart && this.prevSlug !== null) {
      this.frontCover.keepOpenWhenEntering(this.prevSlug);
      return this.scheduleRouteTransition(this.prevSlug, direction);
    }

    if ((direction === 1 && !isAtEnd) || (direction === -1 && !isAtStart)) {
      this.bookService.triggerFlip(direction);
      this.swapPageWhenCovered(direction);
    }
  }

  private swapPageWhenCovered(direction: number): void {
    const isDesktop = this.viewport.isDesktop();
    const coverDelay = turnCoverDelayMs(direction);
    const settleDelay = isDesktop
      ? 500
      : Math.max(50, turnTimingOf(direction, this.environment.viewportWidth()).endMs - coverDelay);
    const swap = (): void => {
      this.hostEl.scrollBy({ left: direction * this.hostEl.clientWidth, behavior: 'instant' });
      this.updateCurrentPage();
      this.lockUntilScrollSettles(settleDelay);
    };
    if (isDesktop) return swap();
    this.pageSwapTimer = setTimeout(swap, coverDelay);
  }

  private scheduleRouteTransition(targetSlug: string, direction: number): void {
    this.clearTimers();
    this.navigation.navigateWithFlip('/' + targetSlug, direction, { state: { turnDirection: direction } });
  }

  public lockUntilScrollSettles(delayMs = 500): void {
    clearTimeout(this.scrollLockTimer);
    this.isScrolling = true;
    this.scrollLockTimer = setTimeout(() => {
      this.isScrolling = false;
      this.updateCurrentPage();
    }, delayMs);
  }

  public revealSectionFromCover(sectionId: string): void {
    const isIdle = !this.isScrolling && !this.navigation.isTransitioning();
    const isOnFrontCover = !this.coverMotion.isOpen() && this.hostEl.scrollLeft < 10;
    if (!isIdle || !isOnFrontCover) return;
    this.revealSection(sectionId);
  }

  public revealSection(sectionId: string): void {
    if (this.navigation.isCoverStage()) this.coverMotion.open();
    this.anchorTarget = sectionId;
    this.triggerScroll();
  }

  public triggerScroll(): void {
    if (!this.anchorTarget) return;
    clearTimeout(this.anchorScrollTimer);
    this.anchorScrollTimer = setTimeout(() => {
      if (scrollToAnchor(this.hostEl, this.anchorTarget)) this.updateCurrentPage();
    }, 100);
  }

  public measurePage(): void {
    if (this.hostEl.clientWidth <= 0) return;
    const totalCols = Math.max(1, this.columnsIn(releasedScrollWidth(this.hostEl)));
    if (isBlankPageOutOfBalance(totalCols, this.needsBlankPage(), this.viewport.isDesktop())) return this.toggleBlankPage();
    extendScrollToColumnEnd(this.hostEl, totalCols, this.viewport.isDesktop());
    this.frontCover.align();
    this.pageMeasured.emit(totalCols);
    this.alignScroll(totalCols);
    this.updateCurrentPage();
  }

  private alignScroll(totalCols: number): void {
    if (this.viewport.isDesktop()) alignScrollToSpread(this.hostEl, totalCols);
    else alignScrollToSinglePage(this.hostEl, totalCols);
  }

  public resetBlankPage(): void { this.needsBlankPage.set(false); }

  private toggleBlankPage(): void {
    this.needsBlankPage.update(needsBlank => !needsBlank);
    clearTimeout(this.remeasureTimer);
    this.remeasureTimer = setTimeout(() => this.measurePage(), 50);
  }

  public columnsIn(width: number): number {
    const columnWidth = this.viewport.isDesktop()
      ? this.hostEl.clientWidth / 2
      : this.hostEl.clientWidth;
    return Math.round(width / columnWidth);
  }

  public updateCurrentPage(): void {
    this.environment.runInBrowser(() => this.bookService.setFeatureSides(this.measurer.readFeatureSides(this.hostEl)));
    if (this.hostEl.clientWidth <= 0) return;
    const scrollLeft = this.hostEl.scrollLeft;
    const current = scrollLeft < 10 ? 1 : this.columnsIn(scrollLeft) + 1;
    this.bookService.setCurrentPage(current);
  }

  public scrollToStart(): void {
    if (typeof this.hostEl.scrollTo !== 'function') return;
    this.hostEl.scrollTo({ left: 0, behavior: 'instant' });
    this.updateCurrentPage();
  }
}
