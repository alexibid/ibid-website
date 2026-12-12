import { computed } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BOOK_NAVIGATION_FIXTURES } from '../../../mocks/book-navigation.mock';
import { BookService } from './book.service';
import { provideEmptyContentRepository } from '../../../mocks/content-repository.mock';
import {
  TURN_TIMING_ROWS,
  createBrowserEnvironmentFake,
  provideBrowserFakes
} from '../../../mocks/browser-fakes.mock';

describe('BookService', () => {
  let bookService: BookService;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({ providers: [provideEmptyContentRepository()] });
    bookService = TestBed.inject(BookService);
  });

  afterEach(() => {
    vi.useRealTimers();
    TestBed.resetTestingModule();
  });

  it('should reset the flip timer on consecutive triggerFlip calls so repeated clicks settle cleanly', () => {
    bookService.triggerFlip(1);
    expect(bookService.isFlipping()).toBe(true);
    expect(bookService.flipDirection()).toBe(1);

    vi.advanceTimersByTime(500);
    expect(bookService.isFlipping()).toBe(true);

    bookService.triggerFlip(-1);
    expect(bookService.isFlipping()).toBe(true);
    expect(bookService.flipDirection()).toBe(-1);

    vi.advanceTimersByTime(500);
    expect(bookService.isFlipping()).toBe(true);

    vi.advanceTimersByTime(400);
    expect(bookService.isFlipping()).toBe(false);
  });

  it('should update the index start pages and the total when the chapter page counts arrive', () => {
    bookService.setRouteOrder([...BOOK_NAVIGATION_FIXTURES.routes]);
    const chapterOneStart = computed(() => bookService.getStartingPage('chapter-one'));
    const totalPages = computed(() => bookService.getTotalPages());
    expect([chapterOneStart(), totalPages()]).toEqual([0, 2]);

    bookService.setPageCount('preface', 4);
    bookService.setPageCount('chapter-one', 6);

    expect([chapterOneStart(), totalPages()]).toEqual([5, 10]);
  });

  it('should expose its state as read-only signals and its navigation requests as a stream screens can only listen to', () => {
    const exposed = [
      bookService.pageCountsUpdated, bookService.activeChapterSlug, bookService.activePageType,
      bookService.currentChapterPage, bookService.isFlipping, bookService.flipDirection,
      bookService.isContentCovered, bookService.featureSides, bookService.dynamicRouteOrder,
      bookService.routesMetadata, bookService.indexRevealRequested
    ];
    const requests: number[] = [];
    bookService.navigationRequest.subscribe(direction => requests.push(direction));

    bookService.requestNavigation(-1);
    bookService.requestNavigation(1);

    exposed.forEach(state => expect(state).not.toHaveProperty('set'));
    expect(bookService.navigationRequest).not.toHaveProperty('next');
    expect(requests).toEqual([-1, 1]);
  });

  it.each(TURN_TIMING_ROWS)('should end a page turn on $label after the turn time of its width', ({ width, turnMs }) => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideEmptyContentRepository(), ...provideBrowserFakes(createBrowserEnvironmentFake({ viewportWidth: width }))]
    });
    const service = TestBed.inject(BookService);

    service.triggerFlip(1);
    vi.advanceTimersByTime(turnMs - 1);
    expect(service.isFlipping()).toBe(true);
    vi.advanceTimersByTime(1);

    expect(service.isFlipping()).toBe(false);
  });
});
