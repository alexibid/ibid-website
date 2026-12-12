import { TestBed } from '@angular/core/testing';
import { BookService } from '../../application/state/book.service';
import { PageType } from '../../domain/models/page-type.enum';
import {
  FAKE_MOBILE_WIDTH,
  createBrowserEnvironmentFake,
  provideBrowserFakes
} from '../../../mocks/browser-fakes.mock';
import { provideEmptyContentRepository } from '../../../mocks/content-repository.mock';
import { BookBackCover } from './book-back-cover';
import type { BookFrontCoverHost } from './book-front-cover';

function startBackCover(prefersReducedMotion: boolean): {
  readonly backCover: BookBackCover;
  readonly bookService: BookService;
  readonly scrollBy: ReturnType<typeof vi.fn>;
} {
  const environment = createBrowserEnvironmentFake({ viewportWidth: FAKE_MOBILE_WIDTH, prefersReducedMotion });
  TestBed.configureTestingModule({ providers: [provideEmptyContentRepository(), ...provideBrowserFakes(environment)] });
  const bookService = TestBed.inject(BookService);
  bookService.setActivePageType(PageType.Exit);
  const scrollBy = vi.fn();
  const host: BookFrontCoverHost = {
    element: Object.assign(document.createElement('div'), { scrollBy }),
    updateCurrentPage: vi.fn(),
    lockUntilScrollSettles: vi.fn(),
    scrollToStart: vi.fn()
  };
  const backCover = TestBed.runInInjectionContext(() => new BookBackCover(host));
  return { backCover, bookService, scrollBy };
}

describe('BookBackCover', () => {
  afterEach(() => {
    vi.useRealTimers();
    TestBed.resetTestingModule();
  });

  it('should swap the column at once without a page turn when the visitor prefers reduced motion', () => {
    const { backCover, bookService, scrollBy } = startBackCover(true);

    backCover.turn(1);

    expect(bookService.isFlipping()).toBe(false);
    expect(scrollBy).toHaveBeenCalledTimes(1);
  });

  it('should play the page turn and swap the column after its delay when motion is allowed', () => {
    vi.useFakeTimers();
    const { backCover, bookService, scrollBy } = startBackCover(false);

    backCover.turn(1);
    expect(bookService.isFlipping()).toBe(true);
    expect(scrollBy).not.toHaveBeenCalled();

    vi.runAllTimers();
    backCover.cancel();

    expect(scrollBy).toHaveBeenCalledTimes(1);
  });
});
