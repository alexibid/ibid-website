import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { PageType } from '../../domain/models/page-type.enum';
import { BookService } from './book.service';
import { NavigationState } from './navigation.state';
import { ViewportState } from './viewport.state';
import { I18nService } from '../../infrastructure/services/i18n.service';
import { BOOK_NAVIGATION_FIXTURES, NAVIGATION_STATE_FIXTURES } from '../../../mocks/book-navigation.mock';
import { provideEmptyContentRepository } from '../../../mocks/content-repository.mock';

@Component({
  selector: 'website-navigation-route-stub',
  standalone: true,
  template: ''
})
class NavigationRouteStubComponent {}

const {
  enRoutes,
  enPrefacePath,
  enChapterPath,
  enChapterUrl,
  enChapterLang,
  enExitUrl,
  ptCoverLang,
  prefaceSlug,
  chapterOneSlug,
  prefacePageCount,
  chapterOnePageCount
} = NAVIGATION_STATE_FIXTURES;

describe('NavigationState', () => {
  let navigation: NavigationState;
  let viewport: ViewportState;
  let bookService: BookService;
  let i18n: I18nService;
  let router: Router;

  beforeEach(() => {
    sessionStorage.clear();
    vi.useFakeTimers();
    document.cookie = 'ibid-lang=; path=/; max-age=0';
    TestBed.configureTestingModule({
      providers: [
        provideEmptyContentRepository(),
        provideRouter([
          {
            path: enChapterPath,
            component: NavigationRouteStubComponent,
            data: { type: PageType.Chapter, lang: enChapterLang }
          },
          { path: '**', component: NavigationRouteStubComponent, data: { type: PageType.Chapter } }
        ])
      ]
    });
    bookService = TestBed.inject(BookService);
    i18n = TestBed.inject(I18nService);
    router = TestBed.inject(Router);
    viewport = TestBed.inject(ViewportState);
    navigation = TestBed.inject(NavigationState);
    bookService.setRouteOrder([...BOOK_NAVIGATION_FIXTURES.routes]);
  });

  afterEach(() => {
    sessionStorage.clear();
    vi.useRealTimers();
    document.cookie = 'ibid-lang=; path=/; max-age=0';
    TestBed.resetTestingModule();
  });

  it('should update currentState page numbers and approachingCover reactively when chapter page counts update', () => {
    bookService.setActivePageType(PageType.Chapter);
    bookService.setActiveChapter(chapterOneSlug);
    bookService.setCurrentPage(1);

    expect(navigation.currentState().page).toBe(0);
    expect(navigation.currentState().leftPage).toBe(-1);
    expect(navigation.currentState().rightPage).toBe(0);

    bookService.setPageCount(prefaceSlug, prefacePageCount);

    viewport.isDesktop.set(false);
    expect(navigation.currentState().page).toBe(prefacePageCount + 1);
    bookService.setCurrentPage(2);
    expect(navigation.currentState().page).toBe(prefacePageCount + 2);

    viewport.isDesktop.set(true);
    bookService.setCurrentPage(1);
    expect(navigation.currentState().page).toBe(prefacePageCount + 1);
    expect(navigation.currentState().leftPage).toBe(prefacePageCount + 1);
    expect(navigation.currentState().rightPage).toBe(prefacePageCount + 2);

    bookService.setCurrentPage(3);
    expect(navigation.currentState().page).toBe(prefacePageCount + 3);
    expect(navigation.currentState().leftPage).toBe(prefacePageCount + 3);
    expect(navigation.currentState().rightPage).toBe(prefacePageCount + 4);

    bookService.setCurrentPage(chapterOnePageCount);
    expect(navigation.approachingCover()).toBe(false);

    bookService.setPageCount(chapterOneSlug, chapterOnePageCount);
    expect(navigation.approachingCover()).toBe(true);
    expect(navigation.currentState().isGoingToCover).toBe(true);

    bookService.setActiveChapter(prefaceSlug);
    bookService.setCurrentPage(1);
    expect(navigation.approachingCover()).toBe(true);
  });

  it('should sync active chapter, page type, and language from route data on direct load', async () => {
    i18n.setLanguage(ptCoverLang);
    bookService.setRouteOrder([...enRoutes]);
    bookService.setPageCount(enPrefacePath, prefacePageCount);
    viewport.isDesktop.set(true);

    await router.navigateByUrl(enChapterUrl);
    TestBed.flushEffects();

    expect(bookService.activeChapterSlug()).toBe(enChapterPath);
    expect(bookService.activePageType()).toBe(PageType.Chapter);
    expect(i18n.currentLangCode()).toBe(enChapterLang);
    expect(navigation.prevLink()).toBe(`/${enPrefacePath}`);
    expect(navigation.nextLink()).toBe(enExitUrl);
    expect(navigation.currentState().lang).toBe(enChapterLang);
    expect(navigation.currentState().page).toBe(prefacePageCount + 1);
    expect(navigation.currentState().leftPage).toBe(prefacePageCount + 1);
    expect(navigation.currentState().rightPage).toBe(prefacePageCount + 2);
  });

  it('should release isTransitioning on navigateWithFlip resolve, reject, cancelScheduledNavigation, NavigationEnd, and ngOnDestroy', async () => {
    const navigateSpy = vi.spyOn(router, 'navigate');
    navigateSpy.mockResolvedValueOnce(true);

    navigation.navigateWithFlip(enChapterUrl, 1, { state: { turnDirection: 1 } });
    expect(navigation.isTransitioning()).toBe(true);
    expect(bookService.isFlipping()).toBe(true);
    expect(bookService.flipDirection()).toBe(1);

    await vi.advanceTimersByTimeAsync(BOOK_NAVIGATION_FIXTURES.navigationDelayMs);
    expect(navigateSpy).toHaveBeenCalledWith([enChapterUrl], { state: { turnDirection: 1 } });
    expect(navigation.isTransitioning()).toBe(false);

    navigateSpy.mockRejectedValueOnce(new Error('navigation failed'));
    navigation.navigateWithFlip(enChapterUrl, -1);
    expect(navigation.isTransitioning()).toBe(true);
    expect(bookService.flipDirection()).toBe(-1);

    await vi.advanceTimersByTimeAsync(BOOK_NAVIGATION_FIXTURES.navigationDelayMs);
    await Promise.resolve();
    expect(navigation.isTransitioning()).toBe(false);

    navigateSpy.mockClear();
    navigation.navigateWithFlip(enChapterUrl, 1);
    expect(navigation.isTransitioning()).toBe(true);
    navigation.cancelScheduledNavigation();
    expect(navigation.isTransitioning()).toBe(false);
    await vi.advanceTimersByTimeAsync(BOOK_NAVIGATION_FIXTURES.navigationDelayMs);
    expect(navigateSpy).not.toHaveBeenCalled();

    navigation.navigateWithFlip(enChapterUrl, 1);
    expect(navigation.isTransitioning()).toBe(true);
    await router.navigateByUrl(enChapterUrl);
    expect(navigation.isTransitioning()).toBe(false);

    navigation.navigateWithFlip(enChapterUrl, 1);
    expect(navigation.isTransitioning()).toBe(true);
    navigation.ngOnDestroy();
    expect(navigation.isTransitioning()).toBe(false);
  });

  it('should resolve slugs from addresses and track the desktop cover stage', async () => {
    expect(navigation.resolveSlugFromUrl('/')).toBe('');
    expect(navigation.resolveSlugFromUrl(`/${enChapterPath}/?p=2#top`)).toBe(enChapterPath);

    viewport.isDesktop.set(true);
    bookService.setActivePageType(PageType.Home);
    expect(navigation.isDesktopCoverStage()).toBe(true);
    bookService.setActivePageType(PageType.Chapter);
    expect(navigation.isDesktopCoverStage()).toBe(false);
  });

  it('should clear transitioning state without console error or unhandled rejection when router.navigate rejects during a chapter change', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const unhandledRejections: unknown[] = [];
    const onUnhandledRejection = (event: PromiseRejectionEvent): void => {
      unhandledRejections.push(event.reason);
    };
    window.addEventListener('unhandledrejection', onUnhandledRejection);

    try {
      viewport.isDesktop.set(false);
      vi.spyOn(router, 'navigate').mockRejectedValueOnce(new Error('chunk load failed'));
      navigation.navigateWithFlip(enChapterUrl, 1);
      expect(navigation.isTransitioning()).toBe(true);

      await vi.advanceTimersByTimeAsync(BOOK_NAVIGATION_FIXTURES.mobileTurnMs);
      await Promise.resolve();

      expect(navigation.isTransitioning()).toBe(false);
      expect(consoleErrorSpy).not.toHaveBeenCalled();
      expect(unhandledRejections).toEqual([]);
    } finally {
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
      consoleErrorSpy.mockRestore();
    }
  });

  it('should expose the admin language of an /admin address without changing the page language', async () => {
    i18n.setLanguage(ptCoverLang);

    await router.navigateByUrl('/admin/en/list');
    TestBed.flushEffects();

    expect(navigation.currentState().isAdmin).toBe(true);
    expect(navigation.currentState().adminLang).toBe('en');
    expect(i18n.currentLangCode()).toBe(ptCoverLang);
  });
});
