import { TestBed } from '@angular/core/testing';
import { BookService } from '../state/book.service';
import { ViewportState } from '../state/viewport.state';
import { RoutingService } from '../../infrastructure/services/routing.service';
import { CONTENT_READ_REPOSITORY } from '../../infrastructure/tokens/content-repository.token';
import { BookFacade } from './book.facade';
import { createRoutingServiceMock } from '../../../mocks/chapter-pagination.mock';
import {
  BOOK_FACADE_FIXTURES,
  createPaginationHost,
  createUnreliableContentRepo
} from '../../../mocks/book-facade.mock';

const { routes, chapterSlugs, unavailableSlug, estimatedPages, viewports, storageKeyOf } = BOOK_FACADE_FIXTURES;

describe('BookFacade pagination', () => {
  let facade: BookFacade;
  let bookService: BookService;
  let content: ReturnType<typeof createUnreliableContentRepo>;
  const estimate = (): number => estimatedPages;
  const startingPages = (): readonly number[] => chapterSlugs.map((slug) => bookService.getStartingPage(slug));

  function startApplication(): void {
    content = createUnreliableContentRepo();
    TestBed.configureTestingModule({
      providers: [
        { provide: CONTENT_READ_REPOSITORY, useValue: content.repo },
        { provide: RoutingService, useValue: createRoutingServiceMock(routes) }
      ]
    });
    bookService = TestBed.inject(BookService);
    bookService.setRouteOrder([...routes]);
    facade = TestBed.inject(BookFacade);
    TestBed.inject(ViewportState).isDesktop.set(true);
  }

  beforeEach(() => {
    sessionStorage.clear();
    startApplication();
  });

  afterEach(() => {
    sessionStorage.clear();
    TestBed.resetTestingModule();
  });

  it('should keep counting pages and show no unhandled error when the content of a chapter cannot be fetched', async () => {
    const unhandled: unknown[] = [];
    const onUnhandled = (event: PromiseRejectionEvent): void => {
      unhandled.push(event.reason);
    };
    window.addEventListener('unhandledrejection', onUnhandled);
    const host = createPaginationHost(viewports.unavailable);

    try {
      content.unavailable.add(unavailableSlug);
      await facade.syncBookPagination(host, estimate);
      await new Promise((resolve) => setTimeout(resolve));

      expect(chapterSlugs.map((slug) => bookService.getChapterPages(slug))).toEqual([1, estimatedPages, estimatedPages]);
      expect(unhandled).toEqual([]);

      content.unavailable.clear();
      await facade.syncBookPagination(host, estimate);

      expect(startingPages()).toEqual([1, 6, 11]);
    } finally {
      window.removeEventListener('unhandledrejection', onUnhandled);
    }
  });

  it('should number the cover index and the chapters from the page counts stored for the same layout', async () => {
    sessionStorage.setItem(storageKeyOf(viewports.stored), JSON.stringify(BOOK_FACADE_FIXTURES.storedCounts));

    await facade.syncBookPagination(createPaginationHost(viewports.stored), estimate);

    expect(content.repo.getPage).not.toHaveBeenCalled();
    expect(chapterSlugs.map((slug) => facade.pageLabelOf(slug))).toEqual(['1', '6', '12']);
  });

  it('should still number the pages correctly when the stored page counts are damaged', async () => {
    sessionStorage.setItem(storageKeyOf(viewports.damaged), BOOK_FACADE_FIXTURES.damagedStoredCounts);

    await facade.syncBookPagination(createPaginationHost(viewports.damaged), estimate);

    expect(startingPages()).toEqual([1, 6, 11]);
    expect(bookService.getTotalPages()).toBe(15);
  });

  it('should count chapter pages once per application and start again from nothing in a new application', async () => {
    const host = createPaginationHost(viewports.unavailable);

    await facade.syncBookPagination(host, estimate);
    const fetchesOfFirstSync = content.repo.getPage.mock.calls.length;
    await facade.syncBookPagination(host, estimate);

    expect(fetchesOfFirstSync).toBeGreaterThan(0);
    expect(content.repo.getPage).toHaveBeenCalledTimes(fetchesOfFirstSync);

    TestBed.resetTestingModule();
    sessionStorage.clear();
    startApplication();
    await facade.syncBookPagination(host, estimate);

    expect(content.repo.getPage).toHaveBeenCalledTimes(fetchesOfFirstSync);
  });
});
