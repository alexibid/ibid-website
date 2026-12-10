import { STORED_PAGE_COUNTS } from '../../../mocks/book-outline.mock';
import { parseStoredPageCounts } from './stored-page-counts.utils';

describe('stored page counts', () => {
  it('should keep only the positive page counts of stored data', () => {
    expect(parseStoredPageCounts(STORED_PAGE_COUNTS.valid)).toEqual(new Map(Object.entries(STORED_PAGE_COUNTS.valid)));
    expect(parseStoredPageCounts(STORED_PAGE_COUNTS.mixed)).toEqual(new Map([['preface', 4]]));
  });

  it('should give no page counts, without failing, when the stored data is missing or damaged', () => {
    STORED_PAGE_COUNTS.damaged.forEach((raw) => expect(parseStoredPageCounts(raw)).toEqual(new Map()));
  });
});
