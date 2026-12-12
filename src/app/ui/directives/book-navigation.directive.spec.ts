import { TestBed } from '@angular/core/testing';
import { NavigationEnd } from '@angular/router';
import { CoverMotionState } from '../../application/state/cover-motion.state';
import { PageType } from '../../domain/models/page-type.enum';
import { BookService } from '../../application/state/book.service';
import {
  BOOK_NAVIGATION_FIXTURES,
  BOOK_NAVIGATION_SCENARIOS,
  stubMotionPreference,
  type BookNavigationHarness,
  type RouterOutcome
} from '../../../mocks/book-navigation.mock';
import {
  createBookNavigationDirective,
  type BookNavigationDirectiveOptions
} from '../../../mocks/book-navigation-directive.mock';
import { BookNavigationDirective } from './book-navigation.directive';

const {
  viewportWidth,
  desktopViewportWidth,
  navigationDelayMs,
  scrollLockMs,
  mobileTurnMs
} = BOOK_NAVIGATION_FIXTURES;
const lastSpreadScroll = BOOK_NAVIGATION_FIXTURES.scrollWidth - viewportWidth;

describe('BookNavigationDirective', () => {
  let harness: BookNavigationHarness;
  let bookService: BookService;
  let coverMotion: CoverMotionState;
  let directive: BookNavigationDirective;

  function createDirective(
    url: string,
    scrollLeft: number,
    options?: BookNavigationDirectiveOptions
  ): void {
    ({ harness, bookService, coverMotion, directive } = createBookNavigationDirective(url, scrollLeft, options));
  }

  async function mobileTurnSettles(): Promise<void> {
    await vi.advanceTimersByTimeAsync(mobileTurnMs);
  }

  function resetDirective(): void {
    directive.ngOnDestroy();
    TestBed.resetTestingModule();
  }

  beforeEach(() => {
    vi.useFakeTimers();
    stubMotionPreference(true);
  });

  afterEach(() => {
    directive.ngOnDestroy();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    TestBed.resetTestingModule();
  });

  it('should scroll one spread and update the current page when next is clicked within the chapter', async () => {
    createDirective('/preface', 0);

    bookService.requestNavigation(1);
    await mobileTurnSettles();

    expect(harness.host.scrollLeft).toBe(viewportWidth);
    expect(bookService.currentChapterPage()).toBe(2);
    expect(harness.router.navigate).not.toHaveBeenCalled();
  });

  it('should keep the current page on a phone until the backward leaf has covered it', async () => {
    createDirective('/preface', viewportWidth);

    bookService.requestNavigation(-1);
    await vi.advanceTimersByTimeAsync(navigationDelayMs);
    expect(harness.host.scrollLeft).toBe(viewportWidth);
    expect(bookService.isContentCovered()).toBe(false);

    await mobileTurnSettles();
    expect(harness.host.scrollLeft).toBe(0);
    expect(bookService.isContentCovered()).toBe(false);
  });

  it('should show the next two pages on desktop when next is clicked and go back on previous in desktop and mobile', async () => {
    createDirective('/preface', 0, { isDesktop: true });

    bookService.requestNavigation(1);
    expect(harness.host.scrollLeft).toBe(desktopViewportWidth);
    expect(bookService.currentChapterPage()).toBe(3);

    await vi.advanceTimersByTimeAsync(scrollLockMs);
    bookService.requestNavigation(-1);
    expect(harness.host.scrollLeft).toBe(0);
    expect(bookService.currentChapterPage()).toBe(1);

    resetDirective();
    createDirective('/preface', viewportWidth);

    bookService.requestNavigation(-1);
    await mobileTurnSettles();
    expect(harness.host.scrollLeft).toBe(0);
    expect(bookService.currentChapterPage()).toBe(1);
  });

  it.each(BOOK_NAVIGATION_SCENARIOS.forwardBoundaryRows)(
    'should navigate forward across $label and reset currentChapterPage to 1 on NavigationEnd',
    async row => {
      createDirective(row.url, row.scrollLeft, { isDesktop: row.isDesktop, pageType: row.pageType });
      harness.host.scrollWidth = row.scrollWidth;
      if (row.coverOpen) coverMotion.open();
      if (row.requiresCoverOpen) {
        bookService.requestNavigation(1);
        expect(coverMotion.isOpen()).toBe(true);
        await vi.advanceTimersByTimeAsync(scrollLockMs);
      }

      bookService.requestNavigation(1);
      expect(harness.stateService.navigateWithFlip).toHaveBeenCalledWith(
        row.expectedTarget,
        1,
        { state: { turnDirection: 1 } }
      );
      await vi.advanceTimersByTimeAsync(navigationDelayMs);

      expect(harness.router.navigate).toHaveBeenCalledWith([row.expectedTarget], { state: { turnDirection: 1 } });

      bookService.setCurrentPage(3);
      harness.router.url = row.expectedTarget;
      harness.router.lastSuccessfulNavigation.set(BOOK_NAVIGATION_SCENARIOS.turnForwardState);
      harness.router.events.next(new NavigationEnd(1, row.url, row.expectedTarget));

      expect(harness.stateService.cancelScheduledNavigation).toHaveBeenCalled();
      expect(bookService.currentChapterPage()).toBe(1);
    }
  );

  it.each(BOOK_NAVIGATION_SCENARIOS.backwardBoundaryRows)(
    'should navigate backward across $label',
    async row => {
      createDirective(row.url, 0);

      bookService.requestNavigation(-1);
      expect(coverMotion.isOpen()).toBe(row.expectedCoverOpen);
      expect(harness.stateService.navigateWithFlip).toHaveBeenCalledWith(
        row.expectedTarget,
        -1,
        { state: { turnDirection: -1 } }
      );
      await vi.advanceTimersByTimeAsync(navigationDelayMs);

      expect(harness.router.navigate).toHaveBeenCalledWith([row.expectedTarget], { state: { turnDirection: -1 } });
    }
  );

  it('should close an open desktop cover on previous and ignore previous when the cover is closed', () => {
    createDirective('/', 0, { isDesktop: true, pageType: PageType.Home });

    bookService.requestNavigation(-1);
    expect(harness.router.navigate).not.toHaveBeenCalled();
    expect(harness.host.scrollBy).not.toHaveBeenCalled();
    expect(harness.host.scrollTo).not.toHaveBeenCalled();
    expect(coverMotion.isOpen()).toBe(false);

    coverMotion.open();
    harness.host.scrollLeft = desktopViewportWidth;
    bookService.requestNavigation(-1);
    expect(coverMotion.isOpen()).toBe(false);
    expect(harness.router.navigate).not.toHaveBeenCalled();
  });

  it('should ignore rapid previous clicks before turn-back scroll settles and stay unlocked after navigation settles', async () => {
    createDirective('/chapter-one', 0);
    bookService.setPageCount('chapter-one', 3);
    harness.router.lastSuccessfulNavigation.set(BOOK_NAVIGATION_SCENARIOS.turnBackState);
    harness.router.events.next(new NavigationEnd(1, '/preface', '/chapter-one'));

    expect(bookService.currentChapterPage()).toBe(3);

    bookService.requestNavigation(-1);
    await vi.advanceTimersByTimeAsync(navigationDelayMs);
    expect(harness.router.navigate).not.toHaveBeenCalled();

    harness.host.scrollLeft = lastSpreadScroll;
    bookService.requestNavigation(-1);
    await mobileTurnSettles();
    expect(harness.host.scrollLeft).toBe(viewportWidth);
    expect(bookService.currentChapterPage()).toBe(2);

    await vi.advanceTimersByTimeAsync(scrollLockMs);
    bookService.requestNavigation(-1);
    await mobileTurnSettles();
    expect(harness.host.scrollLeft).toBe(0);
    expect(bookService.currentChapterPage()).toBe(1);
  });

  it('should open the first page, not the last one, when the browser back or forward button restores a turn-back entry', () => {
    createDirective('/chapter-one', 0);
    bookService.setPageCount('chapter-one', 3);
    harness.router.lastSuccessfulNavigation.set(BOOK_NAVIGATION_SCENARIOS.browserBackState);

    harness.router.events.next(new NavigationEnd(1, '/preface', '/chapter-one'));

    expect(directive.isTurningBack()).toBe(false);
    expect(bookService.currentChapterPage()).toBe(1);
  });

  it.each<RouterOutcome>(['resolve', 'reject', 'pending'])(
    'should ignore rapid clicks in a chapter and during a page turn, then release the lock after navigation %s',
    async outcome => {
      createDirective('/preface', viewportWidth, { outcome });

      bookService.requestNavigation(1);
      bookService.requestNavigation(1);
      await mobileTurnSettles();
      expect(harness.host.scrollLeft).toBe(lastSpreadScroll);
      expect(bookService.currentChapterPage()).toBe(3);
      await vi.advanceTimersByTimeAsync(scrollLockMs);

      bookService.requestNavigation(1);
      bookService.requestNavigation(1);
      bookService.requestNavigation(1);
      await vi.advanceTimersByTimeAsync(navigationDelayMs);
      bookService.requestNavigation(1);
      expect(harness.router.navigate).toHaveBeenCalledTimes(1);

      if (outcome === 'pending') {
        harness.router.events.next(new NavigationEnd(1, '/preface', '/chapter-one'));
      }
      bookService.requestNavigation(1);
      await vi.advanceTimersByTimeAsync(navigationDelayMs);

      expect(harness.router.navigate).toHaveBeenCalledTimes(2);
    }
  );
});
