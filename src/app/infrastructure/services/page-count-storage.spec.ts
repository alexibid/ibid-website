import { STORED_PAGE_COUNTS } from '../../../mocks/book-outline.mock';
import { readStoredPageCounts, writeStoredPageCounts } from './page-count-storage';

describe('page count storage', () => {
  const { cacheKey, valid, damagedStorage } = STORED_PAGE_COUNTS;
  const storageKey = `ibid-pages:${cacheKey}`;

  beforeEach(() => sessionStorage.clear());
  afterEach(() => sessionStorage.clear());

  it('should give back after a reload the page counts stored for the same layout', () => {
    writeStoredPageCounts(cacheKey, new Map(Object.entries(valid)));

    expect(JSON.parse(sessionStorage.getItem(storageKey) ?? '{}')).toEqual(valid);
    expect(readStoredPageCounts(cacheKey)).toEqual(new Map(Object.entries(valid)));
  });

  it('should give no page counts, without failing, when nothing or damaged data is stored', () => {
    expect(readStoredPageCounts(cacheKey)).toEqual(new Map());

    damagedStorage.forEach((raw) => {
      sessionStorage.setItem(storageKey, raw);
      expect(readStoredPageCounts(cacheKey)).toEqual(new Map());
    });
  });
});
