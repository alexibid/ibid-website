import { TestBed } from '@angular/core/testing';
import { CHAPTER_PAGINATION_FIXTURES, createBookPaginationDeps } from '../../../mocks/chapter-pagination.mock';
import { createBrowserEnvironmentFake, provideBrowserFakes } from '../../../mocks/browser-fakes.mock';
import { syncAllChapterPageCounts, type ChapterEstimator } from './chapter-page-counts';

const { precedingSlugs: [first], desktopViewport } = CHAPTER_PAGINATION_FIXTURES;
const FONT_WAIT_MS = 250;

function createHost(isConnected: boolean): HTMLElement {
  const host = document.createElement('div');
  Object.defineProperty(host, 'clientWidth', { value: desktopViewport.width - 15, configurable: true });
  Object.defineProperty(host, 'clientHeight', { value: desktopViewport.height - 15, configurable: true });
  if (isConnected) document.body.append(host);
  return host;
}

describe('chapter page counts while the fonts load', () => {
  let environment: ReturnType<typeof createBrowserEnvironmentFake>;
  const estimator = vi.fn<ChapterEstimator>(() => 6);

  beforeEach(() => {
    sessionStorage.clear();
    vi.useFakeTimers();
    estimator.mockClear();
    environment = createBrowserEnvironmentFake({ fontsLoaded: false });
    TestBed.configureTestingModule({ providers: provideBrowserFakes(environment) });
  });

  afterEach(() => {
    document.body.replaceChildren();
    sessionStorage.clear();
    vi.useRealTimers();
    TestBed.resetTestingModule();
  });

  async function syncWhileFontsLoad(isConnected: boolean) {
    const deps = createBookPaginationDeps(true);
    const sync = syncAllChapterPageCounts(createHost(isConnected), deps, estimator);
    await vi.advanceTimersByTimeAsync(FONT_WAIT_MS);
    await sync;
    return deps;
  }

  it('should keep the estimates out of the book until the fonts have loaded, then count again', async () => {
    const deps = await syncWhileFontsLoad(true);
    const estimatesBeforeFonts = estimator.mock.calls.length;
    expect(deps.bookService.getChapterPages(first)).toBe(1);
    expect(sessionStorage.length).toBe(0);

    environment.finishFonts();
    await vi.advanceTimersByTimeAsync(FONT_WAIT_MS);

    expect(estimator.mock.calls.length).toBeGreaterThan(estimatesBeforeFonts);
    expect(deps.bookService.getChapterPages(first)).toBe(6);
    expect(sessionStorage.length).toBeGreaterThan(0);
  });

  it('should not count again for a page that is no longer on screen when the fonts load', async () => {
    const deps = await syncWhileFontsLoad(false);
    const estimatesBeforeFonts = estimator.mock.calls.length;

    environment.finishFonts();
    await vi.advanceTimersByTimeAsync(FONT_WAIT_MS);

    expect(estimator).toHaveBeenCalledTimes(estimatesBeforeFonts);
    expect(deps.bookService.getChapterPages(first)).toBe(1);
  });
});
