import { signal } from '@angular/core';
import type { NavigationExtras } from '@angular/router';
import { Subject, of } from 'rxjs';
import { vi } from 'vitest';
import { PageType } from '../app/domain/models/page-type.enum';

export const BOOK_NAVIGATION_FIXTURES = {
  routes: [
    { slug: '', title: 'Cover', type: PageType.Home },
    { slug: 'preface', title: 'Preface', type: PageType.Chapter },
    { slug: 'chapter-one', title: 'Chapter One', type: PageType.Chapter },
    { slug: 'exit', title: 'Exit', type: PageType.Exit }
  ],
  prefaceSlug: 'preface',
  prefaceUrl: '/preface',
  chapterOneUrl: '/chapter-one',
  viewportWidth: 400,
  scrollWidth: 1200,
  desktopViewportWidth: 800,
  desktopScrollWidth: 2400,
  desktopHomeScrollWidth: 1600,
  navigationDelayMs: 450,
  scrollLockMs: 500,
  mobileTurnMs: 950,
  anchorId: 'section-anchor',
  anchorOffsetLeft: 800,
  anchorDelayMs: 100,
  remeasureDelayMs: 50,
  unbalancedScrollWidth: 1000
} as const;

export interface HostElementMock {
  scrollLeft: number;
  clientWidth: number;
  clientHeight: number;
  scrollWidth: number;
  scrollBy: (options: ScrollToOptions) => void;
  scrollTo: (options: ScrollToOptions) => void;
}

export function createHostElementMock(scrollLeft: number): HostElementMock {
  const host: HostElementMock = {
    scrollLeft,
    clientWidth: BOOK_NAVIGATION_FIXTURES.viewportWidth,
    clientHeight: 740,
    scrollWidth: BOOK_NAVIGATION_FIXTURES.scrollWidth,
    scrollBy: vi.fn((options: ScrollToOptions) => { host.scrollLeft += options.left ?? 0; }),
    scrollTo: vi.fn((options: ScrollToOptions) => { host.scrollLeft = options.left ?? 0; })
  };
  return host;
}

export function stubMotionPreference(prefersReducedMotion: boolean): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: prefersReducedMotion,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn()
  }));
}

export type RouterOutcome = 'resolve' | 'reject' | 'pending';

export interface NavigationStateMock {
  readonly extras: { readonly state?: Readonly<Record<string, unknown>> };
  readonly trigger?: 'imperative' | 'popstate';
}

export function createRouterMock(url: string, outcome: RouterOutcome) {
  const navigateResult = (): Promise<boolean> => {
    if (outcome === 'resolve') return Promise.resolve(true);
    if (outcome === 'pending') return new Promise<boolean>(() => undefined);
    return Promise.reject<boolean>(new Error('navigation failed'));
  };
  return {
    url,
    events: new Subject<unknown>(),
    navigate: vi.fn((_commands: unknown[], _extras?: NavigationExtras) => navigateResult()),
    lastSuccessfulNavigation: signal<NavigationStateMock | null>(null)
  };
}

export function createActivatedRouteMock(data: Readonly<Record<string, unknown>> = {}) {
  return { data: of(data), fragment: new Subject<string | null>(), snapshot: { data } };
}

export function createStateServiceMock(isDesktop: boolean, router?: ReturnType<typeof createRouterMock>) {
  const isTransitioning = signal(false);
  let navigationTimer: ReturnType<typeof setTimeout> | undefined;
  const type: PageType | null = PageType.Chapter;
  const adminLang: string | null = null;
  const adminAction: string | null = null;
  const cancelScheduledNavigation = vi.fn(() => {
    clearTimeout(navigationTimer);
    navigationTimer = undefined;
    isTransitioning.set(false);
  });
  const navigateWithFlip = vi.fn((targetUrl: string, _direction: number, extras?: NavigationExtras) => {
    clearTimeout(navigationTimer);
    isTransitioning.set(true);
    navigationTimer = setTimeout(() => {
      navigationTimer = undefined;
      const nav = router ? (extras ? router.navigate([targetUrl], extras) : router.navigate([targetUrl])) : Promise.resolve(true);
      void Promise.resolve(nav).catch(() => false).finally(() => isTransitioning.set(false));
    }, BOOK_NAVIGATION_FIXTURES.navigationDelayMs);
  });
  return {
    isDesktop: signal(isDesktop),
    isTransitioning,
    isDesktopCoverStage: signal(false),
    isCoverStage: signal(false),
    prevLink: signal<string | null>(null),
    nextLink: signal<string | null>(null),
    resolveSlugFromUrl: (rawUrl: string) => rawUrl.split(/[?#]/)[0].replace(/^\/+|\/+$/g, ''),
    cancelScheduledNavigation,
    navigateWithFlip,
    currentState: signal({
      page: 0, rightPage: 0, leftPage: 0, pageInChapter: 1,
      slug: '', lang: 'pt', type, isAdmin: false, adminLang, adminAction,
      isOnCover: false, isGoingToCover: false
    })
  };
}

export function createBookNavigationHarness(url: string, scrollLeft: number, outcome: RouterOutcome) {
  const router = createRouterMock(url, outcome);
  return {
    host: createHostElementMock(scrollLeft),
    router,
    stateService: createStateServiceMock(false, router),
    activatedRoute: createActivatedRouteMock()
  };
}

export type BookNavigationHarness = ReturnType<typeof createBookNavigationHarness>;

export const TURN_FORWARD_NAVIGATION_STATE: NavigationStateMock = { extras: { state: { turnDirection: 1 } } };
export const TURN_BACK_NAVIGATION_STATE: NavigationStateMock = { extras: { state: { turnDirection: -1 } } };
export const BROWSER_BACK_NAVIGATION_STATE: NavigationStateMock = {
  extras: { state: { turnDirection: -1 } },
  trigger: 'popstate'
};

export const BOOK_NAVIGATION_SCENARIOS = {
  forwardBoundaryRows: [
    {
      label: 'chapter last page to next chapter', url: '/preface', pageType: PageType.Chapter, isDesktop: false,
      scrollLeft: BOOK_NAVIGATION_FIXTURES.scrollWidth - BOOK_NAVIGATION_FIXTURES.viewportWidth,
      scrollWidth: BOOK_NAVIGATION_FIXTURES.scrollWidth, coverOpen: false, requiresCoverOpen: false, expectedTarget: '/chapter-one'
    },
    {
      label: 'last chapter last page to exit contact page', url: '/chapter-one', pageType: PageType.Chapter, isDesktop: false,
      scrollLeft: BOOK_NAVIGATION_FIXTURES.scrollWidth - BOOK_NAVIGATION_FIXTURES.viewportWidth,
      scrollWidth: BOOK_NAVIGATION_FIXTURES.scrollWidth, coverOpen: false, requiresCoverOpen: false, expectedTarget: '/exit'
    },
    {
      label: 'open desktop cover index to first chapter', url: '/', pageType: PageType.Home, isDesktop: true,
      scrollLeft: BOOK_NAVIGATION_FIXTURES.desktopViewportWidth, scrollWidth: BOOK_NAVIGATION_FIXTURES.desktopHomeScrollWidth,
      coverOpen: true, requiresCoverOpen: false, expectedTarget: '/preface'
    },
    {
      label: 'closed desktop cover opens then advances to first chapter', url: '/', pageType: PageType.Home, isDesktop: true,
      scrollLeft: 0, scrollWidth: BOOK_NAVIGATION_FIXTURES.desktopHomeScrollWidth,
      coverOpen: false, requiresCoverOpen: true, expectedTarget: '/preface'
    }
  ],
  backwardBoundaryRows: [
    { label: 'exit first page to last chapter', url: '/exit', expectedTarget: '/chapter-one', expectedCoverOpen: false },
    { label: 'chapter first page to previous chapter', url: '/chapter-one', expectedTarget: '/preface', expectedCoverOpen: false },
    { label: 'first chapter first page to cover keeping cover open', url: '/preface', expectedTarget: '/', expectedCoverOpen: true }
  ],
  textAreaGestures: {
    wheelDeltaY: 40, touchStartX: 300, touchEndX: 200, visibleHeight: 100,
    overflowingScrollHeight: 400, fittingScrollHeight: 100, typedText: 'Typed message'
  },
  turnForwardState: TURN_FORWARD_NAVIGATION_STATE,
  turnBackState: TURN_BACK_NAVIGATION_STATE,
  browserBackState: BROWSER_BACK_NAVIGATION_STATE
} as const;

export const NAVIGATION_STATE_FIXTURES = {
  enRoutes: [
    { slug: 'en', title: 'Cover', type: PageType.Home },
    { slug: 'en/preface', title: 'Preface', type: PageType.Chapter },
    { slug: 'en/chapter-one', title: 'Chapter One', type: PageType.Chapter },
    { slug: 'en/exit', title: 'Exit', type: PageType.Exit }
  ],
  enPrefacePath: 'en/preface',
  enChapterPath: 'en/chapter-one',
  enChapterUrl: '/en/chapter-one',
  enChapterLang: 'en',
  enExitUrl: '/en/exit',
  ptCoverLang: 'pt',
  prefaceSlug: 'preface',
  chapterOneSlug: 'chapter-one',
  prefacePageCount: 4,
  chapterOnePageCount: 4
} as const;
