import { TestBed } from '@angular/core/testing';
import {
  CHAPTER_PAGINATION_FIXTURES,
  createBookPaginationDeps
} from '../../../mocks/chapter-pagination.mock';
import {
  createBookMeasurerFake,
  createBrowserEnvironmentFake,
  provideBrowserFakes
} from '../../../mocks/browser-fakes.mock';
import {
  recordMeasuredChapterPage,
  syncAllChapterPageCounts,
  type ChapterEstimator
} from './chapter-page-counts';

const { currentSlug, precedingSlugs: [first, second], desktopViewport, syncTimerMs } = CHAPTER_PAGINATION_FIXTURES;

function createMeasurableHost(): HTMLElement {
  const host = document.createElement('div');
  Object.defineProperty(host, 'clientWidth', { value: desktopViewport.width - 15, configurable: true });
  Object.defineProperty(host, 'clientHeight', { value: desktopViewport.height - 15, configurable: true });
  return host;
}

describe('chapter page counts', () => {
  const measurer = createBookMeasurerFake();

  beforeEach(() => {
    sessionStorage.clear();
    vi.useFakeTimers();
    TestBed.configureTestingModule({ providers: provideBrowserFakes(createBrowserEnvironmentFake(), measurer) });
  });

  afterEach(() => {
    sessionStorage.clear();
    vi.useRealTimers();
    TestBed.resetTestingModule();
  });

  it('should fetch the chapters in the background, keep the page that was measured on screen and estimate the others', async () => {
    const host = createMeasurableHost();
    const deps = createBookPaginationDeps(true);
    const estimator = vi.fn<ChapterEstimator>(() => 5);
    const getPage = vi.spyOn(deps.contentRepo, 'getPage');

    deps.bookService.setPageCount(first, 8);
    recordMeasuredChapterPage(host, deps, { slug: first, totalCols: 8 });
    const syncPromise = syncAllChapterPageCounts(host, deps, estimator);
    expect(getPage).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(syncTimerMs);
    await syncPromise;

    expect(getPage.mock.calls).toEqual([
      [first, { priority: 'low' }],
      [second, { priority: 'low' }]
    ]);
    expect(estimator).toHaveBeenCalledTimes(2);
    expect(deps.bookService.getChapterPages(first)).toBe(8);
    expect(deps.bookService.getChapterPages(second)).toBe(5);
    expect(deps.bookService.getChapterPages(currentSlug)).toBe(5);
  });

  it('should measure through the measurer of the browser and reuse its counts for the same layout', async () => {
    const host = createMeasurableHost();
    const deps = createBookPaginationDeps(true);
    const estimator = vi.fn<ChapterEstimator>(() => 4);

    await syncAllChapterPageCounts(host, deps, estimator);
    const estimatedOnce = estimator.mock.calls.length;
    await syncAllChapterPageCounts(host, deps, estimator);

    expect(estimatedOnce).toBeGreaterThan(0);
    expect(estimator.mock.calls.every(([, , options]) => options.measurer === measurer)).toBe(true);
    expect(measurer.buildPaginationViewportKey).toHaveBeenCalledWith(host, expect.objectContaining({ isDesktop: true }));
    expect(estimator).toHaveBeenCalledTimes(estimatedOnce);
  });

  it('should count again from nothing when the cache of the application is a new one', async () => {
    const host = createMeasurableHost();
    const deps = createBookPaginationDeps(true);
    const estimator = vi.fn<ChapterEstimator>(() => 4);
    await syncAllChapterPageCounts(host, deps, estimator);
    const estimatedOnce = estimator.mock.calls.length;
    sessionStorage.clear();

    const freshDeps = createBookPaginationDeps(true);
    await syncAllChapterPageCounts(host, freshDeps, estimator);

    expect(estimator).toHaveBeenCalledTimes(estimatedOnce * 2);
  });
});
