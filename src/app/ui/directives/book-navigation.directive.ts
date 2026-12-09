import {
  AfterViewInit, DestroyRef, Directive, ElementRef, OnDestroy, OnInit, inject, output, signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, ActivatedRoute, NavigationEnd } from '@angular/router';
import { BookService, readFeatureSides, turnCoverDelayMs } from '../../infrastructure/services/book.service';
import { StateService } from '../../application/state/state.service';
import { CoverMotionState } from '../../application/state/cover-motion.state';
import { fromEvent, merge } from 'rxjs';
import { TextSizeService } from '../../infrastructure/services/text-size.service';
import { debounceTime, filter } from 'rxjs/operators';
import { focusScrollTargetOf, keyDirectionOf, ownsPageKeys, ownsPointerGesture, snapFocusScrollTo } from './book-navigation-target';
import { columnsWithoutBlank, lastSpreadPageOf, needsBlankPage } from '../../domain/utils/page-balance.utils';
import { anchorOf, isFragmentOnlyNavigation } from './book-page-fragment';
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
  private readonly stateService = inject(StateService);
  private readonly coverMotion = inject(CoverMotionState);
  private readonly textSize = inject(TextSizeService);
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
  private readonly isBrowser = this.stateService.isBrowser;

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
  get currentSlug(): string { return this.stateService.resolveSlugFromUrl(this.router.url); }

  get nextSlug(): string | null {
    const link = this.stateService.nextLink();
    return link === null ? null : this.stateService.resolveSlugFromUrl(link);
  }

  get prevSlug(): string | null {
    const link = this.stateService.prevLink();
    return link === null ? null : this.stateService.resolveSlugFromUrl(link);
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
    if (!this.isBrowser) return;
    this.bookService.setActiveChapter(this.currentSlug);
    merge(fromEvent(window, 'resize'), this.textSize.resized)
      .pipe(debounceTime(300), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.measurePage());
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
    this.stateService.cancelScheduledNavigation();
  }

  private onNavigationEnd(): void {
    if (isFragmentOnlyNavigation(this.router)) return;
    this.clearTimers();
    this.isScrolling = false;
    this.turningBack = this.readTurningBack();
    const slug = this.currentSlug;
    this.bookService.setActiveChapter(slug);
    const total = this.bookService.getChapterPages(slug);
    const lastPage = lastSpreadPageOf(total, this.stateService.isDesktop());
    this.bookService.setCurrentPage(this.turningBack ? lastPage : 1);
  }

  public isTurningBack(): boolean { return this.turningBack || this.readTurningBack(); }

  private readTurningBack(): boolean {
    return typeof this.router.lastSuccessfulNavigation === 'function' && this.router.lastSuccessfulNavigation()?.extras.state?.['turnDirection'] === -1;
  }

  onFocusIn(event: FocusEvent): void {
    if (!this.isBrowser || this.stateService.isTransitioning()) return;
    const targetScroll = focusScrollTargetOf(this.hostEl, event.target, this.stateService.isDesktop());
    if (targetScroll === null) return;
    if (this.stateService.isCoverStage() && !this.coverMotion.isOpen() && targetScroll > 0) this.coverMotion.open();
    snapFocusScrollTo(this.hostEl, targetScroll, () => this.updateCurrentPage());
  }

  onKeyDown(event: KeyboardEvent): void {
    if (!this.isBrowser || this.isScrolling || this.stateService.isTransitioning()) return;
    if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    if (ownsPageKeys(event)) return;
    const direction = keyDirectionOf(event.key);
    if (direction === 0) return;
    event.preventDefault();
    this.handleNavigation(direction);
  }

  onWheel(event: WheelEvent): void {
    if (!this.isBrowser || this.isScrolling || this.stateService.isTransitioning()) return;
    if (ownsPointerGesture(event.target)) return;
    if (Math.abs(event.deltaY) > 30) this.handleNavigation(event.deltaY > 0 ? 1 : -1);
  }

  onTouchStart(event: TouchEvent): void {
    if (!this.isBrowser || event.touches.length === 0) return;
    this.lastTouchX = event.touches[0].clientX;
    this.lastTouchY = event.touches[0].clientY;
  }

  onTouchMove(event: TouchEvent): void {
    if (!this.isBrowser || this.isScrolling || this.stateService.isTransitioning()) return;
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
    if (!hostElement || this.isScrolling || this.stateService.isTransitioning()) return;
    if (this.coverMotion.isTurning()) return;
    if (!this.stateService.isDesktop() && this.bookService.isFlipping()) return;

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
    const swap = (): void => {
      this.hostEl.scrollBy({ left: direction * this.hostEl.clientWidth, behavior: 'instant' });
      this.updateCurrentPage();
      this.lockUntilScrollSettles();
    };
    if (this.stateService.isDesktop()) return swap();
    this.pageSwapTimer = setTimeout(swap, turnCoverDelayMs(direction));
  }

  private scheduleRouteTransition(targetSlug: string, direction: number): void {
    this.clearTimers();
    this.stateService.navigateWithFlip('/' + targetSlug, direction, { state: { turnDirection: direction } });
  }

  public lockUntilScrollSettles(): void {
    clearTimeout(this.scrollLockTimer);
    this.isScrolling = true;
    this.scrollLockTimer = setTimeout(() => {
      this.isScrolling = false;
      this.updateCurrentPage();
    }, 500);
  }

  public revealSectionFromCover(sectionId: string): void {
    const isIdle = !this.isScrolling && !this.stateService.isTransitioning();
    const isOnFrontCover = !this.coverMotion.isOpen() && this.hostEl.scrollLeft < 10;
    if (!this.isBrowser || !isIdle || !isOnFrontCover) return;
    this.revealSection(sectionId);
  }

  public revealSection(sectionId: string): void {
    if (this.stateService.isCoverStage()) this.coverMotion.open();
    this.anchorTarget = sectionId;
    this.triggerScroll();
  }

  public triggerScroll(): void {
    if (!this.isBrowser || !this.anchorTarget) return;
    clearTimeout(this.anchorScrollTimer);
    this.anchorScrollTimer = setTimeout(() => {
      const targetElement = document.getElementById(this.anchorTarget);
      const viewportWidth = this.hostEl.clientWidth;
      if (targetElement && viewportWidth > 0) {
        const targetScroll = Math.floor(targetElement.offsetLeft / viewportWidth) * viewportWidth;
        this.hostEl.scrollTo({ left: targetScroll, behavior: 'instant' });
        this.updateCurrentPage();
      }
    }, 100);
  }

  public measurePage(): void {
    if (!this.isBrowser || this.hostEl.clientWidth <= 0) return;
    const totalCols = Math.max(1, this.columnsIn(this.hostEl.scrollWidth));
    if (this.isBlankPageOutOfBalance(totalCols)) return this.toggleBlankPage();
    this.frontCover.align();
    this.pageMeasured.emit(totalCols);
    this.alignScrollToPage(totalCols);
    this.updateCurrentPage();
  }

  private alignScrollToPage(totalCols: number): void {
    const pageWidth = this.hostEl.clientWidth;
    if (pageWidth <= 0 || this.hostEl.scrollLeft <= 0 || typeof this.hostEl.scrollTo !== 'function') return;
    const isDesktop = this.stateService.isDesktop();
    const maxScroll = Math.max(0, (lastSpreadPageOf(totalCols, isDesktop) - 1) * (isDesktop ? pageWidth / 2 : pageWidth));
    const snapped = Math.min(maxScroll, Math.round(this.hostEl.scrollLeft / pageWidth) * pageWidth);
    if (Math.abs(this.hostEl.scrollLeft - snapped) > 1) this.hostEl.scrollTo({ left: snapped, behavior: 'instant' });
  }

  public resetBlankPage(): void { this.needsBlankPage.set(false); }

  private isBlankPageOutOfBalance(totalCols: number): boolean {
    const columns = columnsWithoutBlank(totalCols, this.needsBlankPage());
    return this.stateService.isDesktop() && needsBlankPage(columns, true) !== this.needsBlankPage();
  }

  private toggleBlankPage(): void {
    this.needsBlankPage.update(needsBlank => !needsBlank);
    clearTimeout(this.remeasureTimer);
    this.remeasureTimer = setTimeout(() => this.measurePage(), 50);
  }

  public columnsIn(width: number): number {
    const columnWidth = this.stateService.isDesktop()
      ? this.hostEl.clientWidth / 2
      : this.hostEl.clientWidth;
    return Math.round(width / columnWidth);
  }

  public updateCurrentPage(): void {
    this.bookService.setFeatureSides(readFeatureSides(this.hostEl));
    if (!this.isBrowser || this.hostEl.clientWidth <= 0) return;
    const scrollLeft = this.hostEl.scrollLeft;
    const current = scrollLeft < 10 ? 1 : this.columnsIn(scrollLeft) + 1;
    this.bookService.setCurrentPage(current);
  }

  public scrollToStart(): void {
    if (!this.isBrowser || typeof this.hostEl.scrollTo !== 'function') return;
    this.hostEl.scrollTo({ left: 0, behavior: 'instant' });
    this.updateCurrentPage();
  }
}
