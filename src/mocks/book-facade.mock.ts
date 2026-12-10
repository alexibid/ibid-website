import type { CmsPage } from '../app/domain/models/cms.interface';
import { PageType } from '../app/domain/models/page-type.enum';
import { CHAPTER_PAGINATION_FIXTURES, createChapterPaginationContentRepoMock } from './chapter-pagination.mock';

type Viewport = { readonly width: number; readonly height: number };

const rapidChapter = (id: string, title: string): CmsPage => ({
  id,
  title,
  content: `<p>${title}</p>`,
  type: PageType.Chapter,
  lang: 'pt',
  metadata: {}
});

export const BOOK_FACADE_FIXTURES = {
  routes: CHAPTER_PAGINATION_FIXTURES.routes,
  chapterSlugs: ['pt/first', 'pt/second', 'pt/current'],
  unavailableSlug: 'pt/first',
  estimatedPages: 5,
  storedCounts: CHAPTER_PAGINATION_FIXTURES.coldReloadCounts,
  damagedStoredCounts: '{"pt/first":-1,"pt/second":"6","pt/current":0}',
  viewports: {
    unavailable: { width: 901, height: 701 },
    damaged: { width: 902, height: 702 },
    stored: { width: 903, height: 703 }
  },
  storageKeyOf: (viewport: Viewport): string => CHAPTER_PAGINATION_FIXTURES.coldReloadStorageKey(viewport, true),
  rapidChapters: [rapidChapter('chapter-a', 'Chapter A'), rapidChapter('chapter-b', 'Chapter B'), rapidChapter('chapter-c', 'Chapter C')]
} as const;

export function createPaginationHost(viewport: Viewport): HTMLElement {
  const host = document.createElement('div');
  Object.defineProperty(host, 'clientWidth', { value: viewport.width, configurable: true });
  Object.defineProperty(host, 'clientHeight', { value: viewport.height, configurable: true });
  return host;
}

export function createUnreliableContentRepo() {
  const unavailable = new Set<string>();
  const repo = createChapterPaginationContentRepoMock();
  const fetchPage = repo.getPage.getMockImplementation() ?? repo.getPage;
  repo.getPage.mockImplementation(async (id: string) => {
    if (unavailable.has(id)) throw new Error(`Content unavailable: ${id}`);
    return fetchPage(id);
  });
  return { repo, unavailable };
}
