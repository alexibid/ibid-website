import { type PageSizes, loadSizeBudgets } from '../mocks/static-css-tools.mock';

const FOLD_LIMIT = 14 * 1024;
const WITHIN_BUDGETS: PageSizes = {
  file: 'en/chapter/index.html', foldBrotli: FOLD_LIMIT, trailingBrotli: 40 * 1024,
  cssMobile: 1024, cssDesktop: 2048, criticalPath: 4096
};

describe('Page size budgets', () => {
  it('should fail a page whose above-the-fold HTML is over 14 KB compressed', async () => {
    const { failuresOf } = await loadSizeBudgets();

    expect(failuresOf({ ...WITHIN_BUDGETS, foldBrotli: FOLD_LIMIT + 1 })).toEqual([
      `en/chapter/index.html: foldBrotli ${FOLD_LIMIT + 1} B > ${FOLD_LIMIT} B`
    ]);
  });

  it('should put no 14 KB limit on what follows the fold', async () => {
    const { failuresOf, LIMITS } = await loadSizeBudgets();

    expect(failuresOf(WITHIN_BUDGETS)).toEqual([]);
    expect(Object.keys(LIMITS)).not.toContain('trailingBrotli');
  });

  it('should keep the other budgets as they were', async () => {
    const { LIMITS } = await loadSizeBudgets();

    expect(LIMITS).toEqual({ foldBrotli: FOLD_LIMIT, cssMobile: 10 * 1024, cssDesktop: 50 * 1024, criticalPath: 170 * 1024 });
  });
});
