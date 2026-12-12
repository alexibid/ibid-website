import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { NavigationState } from '../../../../application/state/navigation.state';
import { ViewportState } from '../../../../application/state/viewport.state';
import { PageType } from '../../../../domain/models/page-type.enum';
import { BookService } from '../../../../application/state/book.service';
import {
  BOOK_NAVIGATION_FIXTURES,
  createRouterMock,
  stubMotionPreference
} from '../../../../../mocks/book-navigation.mock';
import { PageTurn } from '../page-turn/page-turn';
import { Footer } from './footer';
import { provideEmptyContentRepository } from '../../../../../mocks/content-repository.mock';

function queryFooterEl(fixture: ComponentFixture<Footer>, selector: string): HTMLElement | null {
  const root = fixture.nativeElement;
  if (!(root instanceof HTMLElement)) {
    throw new Error('Footer nativeElement is not an HTMLElement');
  }
  const el = root.querySelector(selector);
  return el instanceof HTMLElement ? el : null;
}

function queryButton(fixture: ComponentFixture<Footer>, selector: string): HTMLButtonElement {
  const el = queryFooterEl(fixture, selector);
  if (!(el instanceof HTMLButtonElement)) {
    throw new Error(`Button not found: ${selector}`);
  }
  return el;
}

const { prefaceSlug, prefaceUrl, chapterOneUrl } = BOOK_NAVIGATION_FIXTURES;

describe('Footer navigation failure', () => {
  let fixture: ComponentFixture<Footer>;
  let bookService: BookService;
  let navigation: NavigationState;
  let viewport: ViewportState;
  let router: ReturnType<typeof createRouterMock>;

  beforeEach(async () => {
    sessionStorage.clear();
    vi.useFakeTimers();
    stubMotionPreference(true);
    router = createRouterMock(prefaceUrl, 'resolve');
    await TestBed.configureTestingModule({
      imports: [Footer],
      providers: [{ provide: Router, useValue: router }, provideEmptyContentRepository()]
    }).compileComponents();
    bookService = TestBed.inject(BookService);
    navigation = TestBed.inject(NavigationState);
    viewport = TestBed.inject(ViewportState);
    bookService.setRouteOrder([...BOOK_NAVIGATION_FIXTURES.routes]);
    const pageTurn = TestBed.runInInjectionContext(() => new PageTurn());
    fixture = TestBed.createComponent(Footer);
    fixture.componentRef.setInput('pageTurn', pageTurn);
    fixture.detectChanges();
  });

  afterEach(() => {
    sessionStorage.clear();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    TestBed.resetTestingModule();
  });

  it('should keep page buttons and page numbers working with no console error or unhandled rejection when a chapter change rejects router.navigate', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const unhandledRejections: unknown[] = [];
    const onUnhandledRejection = (event: PromiseRejectionEvent): void => {
      unhandledRejections.push(event.reason);
    };
    window.addEventListener('unhandledrejection', onUnhandledRejection);

    try {
      router.navigate.mockRejectedValueOnce(new Error('chunk load failed'));
      const requests: number[] = [];
      const sub = bookService.navigationRequest.subscribe((direction) => requests.push(direction));

      viewport.isDesktop.set(false);
      bookService.setActivePageType(PageType.Chapter);
      bookService.setActiveChapter(prefaceSlug);
      bookService.setPageCount(prefaceSlug, 4);
      bookService.setCurrentPage(2);
      fixture.detectChanges();

      queryButton(fixture, '.chapter-next').click();
      await vi.advanceTimersByTimeAsync(BOOK_NAVIGATION_FIXTURES.mobileTurnMs);
      await Promise.resolve();
      fixture.detectChanges();

      expect(router.navigate).toHaveBeenCalledWith([chapterOneUrl], { state: { turnDirection: 1 } });
      expect(consoleErrorSpy).not.toHaveBeenCalled();
      expect(unhandledRejections).toEqual([]);
      expect(navigation.isTransitioning()).toBe(false);
      expect(bookService.isFlipping()).toBe(false);
      expect(queryFooterEl(fixture, '.page-left')?.textContent?.trim()).toBe('2');
      expect(queryFooterEl(fixture, '.page-right')?.textContent?.trim()).toBe('2');

      const nextButton = queryButton(fixture, '.page-next');
      const prevButton = queryButton(fixture, '.page-prev');
      nextButton.click();
      prevButton.click();
      expect(requests).toEqual([1, -1]);

      bookService.setCurrentPage(3);
      fixture.detectChanges();
      expect(queryFooterEl(fixture, '.page-left')?.textContent?.trim()).toBe('3');
      expect(queryFooterEl(fixture, '.page-right')?.textContent?.trim()).toBe('3');

      sub.unsubscribe();
    } finally {
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
      consoleErrorSpy.mockRestore();
    }
  });
});
