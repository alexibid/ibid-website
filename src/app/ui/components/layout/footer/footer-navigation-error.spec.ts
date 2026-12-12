import { ChangeDetectionStrategy, Component, ErrorHandler } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, RouterLink, Routes } from '@angular/router';
import { provideBookRouter } from '../../../../app.config';
import { GlobalErrorHandler } from '../../../../infrastructure/handlers/global-error.handler';
import { NavigationState } from '../../../../application/state/navigation.state';
import { ViewportState } from '../../../../application/state/viewport.state';
import { PageType } from '../../../../domain/models/page-type.enum';
import { BookService } from '../../../../application/state/book.service';
import {
  BOOK_NAVIGATION_FIXTURES,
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

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ''
})
class StubBookRouteComponent {}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `<a [routerLink]="chapterOneUrl">Broken Chapter</a>`
})
class BrokenChapterLinkHost {
  protected readonly chapterOneUrl = chapterOneUrl;
}

const BOOK_ROUTER_TEST_ROUTES: Routes = [
  { path: '', component: StubBookRouteComponent },
  { path: prefaceSlug, component: StubBookRouteComponent },
  { path: 'chapter-one', loadComponent: () => Promise.reject(new Error('chunk load failed')) },
  { path: 'exit', component: StubBookRouteComponent }
];

describe('Footer with provideBookRouter', () => {
  let fixture: ComponentFixture<Footer>;
  let bookService: BookService;
  let navigation: NavigationState;
  let viewport: ViewportState;
  let router: Router;
  let errorHandler: ErrorHandler;
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;
  let handleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    sessionStorage.clear();
    vi.useFakeTimers();
    stubMotionPreference(true);
    await TestBed.configureTestingModule({
      imports: [Footer, BrokenChapterLinkHost],
      providers: [
        provideBookRouter(BOOK_ROUTER_TEST_ROUTES),
        { provide: ErrorHandler, useClass: GlobalErrorHandler },
        provideEmptyContentRepository()
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    errorHandler = TestBed.inject(ErrorHandler);
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    handleErrorSpy = vi.spyOn(errorHandler, 'handleError');

    bookService = TestBed.inject(BookService);
    navigation = TestBed.inject(NavigationState);
    viewport = TestBed.inject(ViewportState);
    viewport.isDesktop.set(false);
    bookService.setRouteOrder([...BOOK_NAVIGATION_FIXTURES.routes]);
    bookService.setPageCount(prefaceSlug, 4);
    await router.navigateByUrl(prefaceUrl);
    bookService.setActivePageType(PageType.Chapter);
    bookService.setActiveChapter(prefaceSlug);
    bookService.setCurrentPage(2);

    const pageTurn = TestBed.runInInjectionContext(() => new PageTurn());
    fixture = TestBed.createComponent(Footer);
    fixture.componentRef.setInput('pageTurn', pageTurn);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  afterEach(() => {
    sessionStorage.clear();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    TestBed.resetTestingModule();
  });

  it('should keep page buttons, page number, and navigation working with no console error when a chapter change fails', async () => {
    const requests: number[] = [];
    const sub = bookService.navigationRequest.subscribe((direction) => requests.push(direction));

    queryButton(fixture, '.chapter-next').click();
    await vi.advanceTimersByTimeAsync(BOOK_NAVIGATION_FIXTURES.mobileTurnMs);
    fixture.detectChanges();

    expect(consoleErrorSpy).not.toHaveBeenCalled();
    expect(handleErrorSpy).not.toHaveBeenCalled();
    expect(navigation.isTransitioning()).toBe(false);
    expect(bookService.isFlipping()).toBe(false);
    expect(router.url).toBe(prefaceUrl);
    expect(bookService.activeChapterSlug()).toBe(prefaceSlug);
    expect(bookService.currentChapterPage()).toBe(2);
    expect(queryFooterEl(fixture, '.page-left')?.textContent?.trim()).toBe('2');

    const prevButton = queryButton(fixture, '.page-prev');
    const nextButton = queryButton(fixture, '.page-next');
    expect(prevButton.disabled).toBe(false);
    expect(nextButton.disabled).toBe(false);

    nextButton.click();
    expect(requests).toEqual([1]);

    queryButton(fixture, '.chapter-prev').click();
    await vi.advanceTimersByTimeAsync(BOOK_NAVIGATION_FIXTURES.mobileTurnMs);
    expect(router.url).toBe('/');

    sub.unsubscribe();
  });

  it('should not emit unhandled errors or break state when a chapter change fails via RouterLink or navigateByUrl', async () => {
    const linkHost = TestBed.createComponent(BrokenChapterLinkHost);
    linkHost.detectChanges();
    const anchor = linkHost.nativeElement instanceof HTMLElement ? linkHost.nativeElement.querySelector('a') : null;
    expect(anchor instanceof HTMLAnchorElement).toBe(true);
    anchor?.click();
    await vi.advanceTimersByTimeAsync(0);

    const directResult = await router.navigateByUrl(chapterOneUrl);
    expect(directResult).toBe(false);
    expect(consoleErrorSpy).not.toHaveBeenCalled();
    expect(handleErrorSpy).not.toHaveBeenCalled();
    expect(navigation.isTransitioning()).toBe(false);
    expect(bookService.isFlipping()).toBe(false);
    expect(router.url).toBe(prefaceUrl);
    expect(bookService.activeChapterSlug()).toBe(prefaceSlug);
    expect(bookService.currentChapterPage()).toBe(2);

    const workingResult = await router.navigateByUrl('/exit');
    expect(workingResult).toBe(true);
    expect(router.url).toBe('/exit');
  });
});
