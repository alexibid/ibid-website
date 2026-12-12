import { EnvironmentInjector, Injector, PLATFORM_ID, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import type { CmsPage, CmsRouteOrderEntry } from '../app/domain/models/cms.interface';
import { PageType } from '../app/domain/models/page-type.enum';
import type { BookPaginationDeps } from '../app/application/state/chapter-page-counts';
import { BOOK_MEASURER, BROWSER_ENVIRONMENT } from '../app/application/tokens/browser.tokens';
import { BookService } from '../app/application/state/book.service';
import { ChapterPageCountsState } from '../app/application/state/chapter-page-counts.state';
import { RoutingService } from '../app/infrastructure/services/routing.service';
import { TURN_BACK_NAVIGATION_STATE, createRouterMock } from './book-navigation.mock';

const PARAGRAPH_BODY =
  '<p>Alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima mike november ' +
  'oscar papa quebec romeo sierra tango uniform victor whiskey xray yankee zulu alpha bravo ' +
  'charlie delta echo foxtrot golf hotel india juliet kilo lima mike november oscar papa quebec ' +
  'romeo sierra tango uniform victor whiskey xray yankee zulu.</p>';

export const MULTI_PARAGRAPH_HTML = PARAGRAPH_BODY.repeat(12);

export const PRECEDING_CHAPTER_PAGE_ROWS = [
  { isDesktop: true, minPages: 2 },
  { isDesktop: false, minPages: 2 }
] as const;

export const CHAPTER_PAGINATION_FIXTURES = {
  routes: [
    { slug: 'pt', title: 'Cover', type: PageType.Home, content: '<p>Cover</p>' },
    { slug: 'pt/first', title: 'First', type: PageType.Chapter, content: '' },
    { slug: 'pt/second', title: 'Second', type: PageType.Chapter, content: '' },
    { slug: 'pt/current', title: 'Current', type: PageType.Chapter, content: '<p>Current chapter</p>' },
    { slug: 'pt/contactos', title: 'Contact', type: PageType.Exit, content: '<p>Contact</p>' }
  ],
  currentUrl: '/pt/current',
  currentSlug: 'pt/current',
  precedingSlugs: ['pt/first', 'pt/second'],
  chapterInput: {
    pageId: 'chapter-current', title: 'Current', lang: 'pt', type: PageType.Chapter,
    content: '<p>Current chapter</p>', metadata: { location: 'III' }, location: 'III'
  },
  desktopViewport: { width: 1000, height: 765, scrollWidth: 3000 },
  mobileViewport: { width: 380, height: 740, scrollWidth: 2280 },
  footerCacheViewport: { width: 920, height: 720 },
  coldReloadViewport: { width: 845, height: 695 },
  coldReloadCounts: { 'pt/first': 5, 'pt/second': 6, 'pt/current': 8 },
  measuredPages: 6,
  landingDelayMs: 100,
  syncTimerMs: 300,
  precedingRows: PRECEDING_CHAPTER_PAGE_ROWS,
  turnBackState: TURN_BACK_NAVIGATION_STATE,
  coldReloadStorageKey: createColdReloadStorageKey
} as const;

export function createColdReloadStorageKey(
  viewport: { readonly width: number; readonly height: number },
  isDesktop: boolean
): string {
  const loaded = document.fonts?.status === 'loaded' ? 'f1' : 'f0';
  const sig = CHAPTER_PAGINATION_FIXTURES.routes
    .filter(route => route.type === PageType.Chapter)
    .map(route => `${route.slug}:${route.slug}:${route.title.length}:${route.content.length}`)
    .join('|');
  return `ibid-pages:${viewport.width}x${viewport.height}:${isDesktop}:${loaded}:${sig}`;
}

export function createRoutingServiceMock(pages: readonly { slug: string; title: string; type: PageType; content?: string }[]) {
  const byPath = new Map(pages.map(page => [page.slug, page]));
  return {
    routeOrder: signal<readonly CmsRouteOrderEntry[]>([]),
    hasPage: vi.fn((path: string, type: PageType) => byPath.get(path)?.type === type),
    getPage: vi.fn((path: string) => {
      const page = byPath.get(path);
      if (!page) throw new Error(`Unknown CMS page: ${path}`);
      return { pageId: path, title: page.title, lang: 'pt', type: page.type, content: page.content ?? `<p>${page.title}</p>` };
    })
  };
}

export function createChapterPaginationContentRepoMock(chapterHtml: string = MULTI_PARAGRAPH_HTML) {
  const byId = new Map<string, CmsPage>(
    CHAPTER_PAGINATION_FIXTURES.routes.map(route => [
      route.slug,
      { id: route.slug, title: route.title, content: route.content || chapterHtml, type: route.type, lang: 'pt', metadata: {} }
    ])
  );
  return {
    loadSections: vi.fn(async () => [] as CmsPage[]),
    getUrls: vi.fn(async () => []),
    getPages: vi.fn(async () => Array.from(byId.values())),
    getPage: vi.fn(async (id: string) => {
      const page = byId.get(id);
      if (!page) throw new Error(`Page not found: ${id}`);
      return page;
    })
  };
}

export function createBookPaginationDeps(isDesktop: boolean, chapterHtml: string = MULTI_PARAGRAPH_HTML): BookPaginationDeps {
  const injector = Injector.create({
    providers: [
      { provide: PLATFORM_ID, useValue: 'browser' },
      { provide: BookService, useClass: BookService },
      { provide: RoutingService, useValue: createRoutingServiceMock(CHAPTER_PAGINATION_FIXTURES.routes) }
    ],
    parent: TestBed.inject(EnvironmentInjector)
  });
  const bookService = injector.get(BookService);
  bookService.setRouteOrder([...CHAPTER_PAGINATION_FIXTURES.routes]);
  return {
    bookService,
    routingService: injector.get(RoutingService),
    contentRepo: createChapterPaginationContentRepoMock(chapterHtml),
    counts: new ChapterPageCountsState(),
    isDesktop,
    measurer: injector.get(BOOK_MEASURER),
    environment: injector.get(BROWSER_ENVIRONMENT)
  };
}

export function createChapterRouterMock(url: string) {
  return createRouterMock(url, 'resolve');
}

