import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BookService } from '../state/book.service';
import { ViewportState } from '../state/viewport.state';
import { RoutingService } from '../../infrastructure/services/routing.service';
import { CONTENT_READ_REPOSITORY } from '../../infrastructure/tokens/content-repository.token';
import { BookFacade } from './book.facade';
import { ContactFacade } from './contact.facade';
import { createRoutingServiceMock } from '../../../mocks/chapter-pagination.mock';
import {
  BOOK_FACADE_FIXTURES,
  createPaginationHost,
  createUnreliableContentRepo
} from '../../../mocks/book-facade.mock';

const { routes, chapterSlugs, unavailableSlug, estimatedPages, viewports } = BOOK_FACADE_FIXTURES;

describe('ContactFacade pagination', () => {
  let contactFacade: ContactFacade;
  let bookFacade: BookFacade;
  let bookService: BookService;
  let content: ReturnType<typeof createUnreliableContentRepo>;
  const estimate = (): number => estimatedPages;

  beforeEach(() => {
    sessionStorage.clear();
    content = createUnreliableContentRepo();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: CONTENT_READ_REPOSITORY, useValue: content.repo },
        { provide: RoutingService, useValue: createRoutingServiceMock(routes) }
      ]
    });
    bookService = TestBed.inject(BookService);
    bookService.setRouteOrder([...routes]);
    contactFacade = TestBed.inject(ContactFacade);
    bookFacade = TestBed.inject(BookFacade);
    TestBed.inject(ViewportState).isDesktop.set(true);
  });

  afterEach(() => {
    sessionStorage.clear();
    TestBed.resetTestingModule();
  });

  it('should count the chapter pages from the contact page the same way as from the book pages', async () => {
    content.unavailable.add(unavailableSlug);

    await contactFacade.syncBookPagination(createPaginationHost(viewports.unavailable), estimate);

    expect(chapterSlugs.map((slug) => bookService.getChapterPages(slug))).toEqual([1, estimatedPages, estimatedPages]);
  });

  it('should reuse the page counts the book pages already worked out instead of loading the chapters again', async () => {
    const host = createPaginationHost(viewports.damaged);
    await bookFacade.syncBookPagination(host, estimate);
    const fetches = content.repo.getPage.mock.calls.length;

    await contactFacade.syncBookPagination(host, estimate);

    expect(content.repo.getPage).toHaveBeenCalledTimes(fetches);
  });
});
