import { BLANK_PAGE_BALANCE_ROWS, PAGE_BALANCE_ROWS } from '../../../mocks/page-window.mock';
import {
  columnsWithoutBlank,
  evenedColumns,
  isBlankPageOutOfBalance,
  lastSpreadPageOf,
  needsBlankPage
} from './page-balance.utils';

describe('page balance', () => {
  it.each(PAGE_BALANCE_ROWS)(
    'should add a blank page only to an odd desktop chapter for $label',
    ({ columns, isDesktop, needsBlank, evened, lastSpread }) => {
      expect(needsBlankPage(columns, isDesktop)).toBe(needsBlank);
      expect(evenedColumns(columns, isDesktop)).toBe(evened);
      expect(lastSpreadPageOf(evened, isDesktop)).toBe(lastSpread);
      expect(columnsWithoutBlank(evened, needsBlank)).toBe(columns);
    }
  );

  it.each(BLANK_PAGE_BALANCE_ROWS)(
    'should ask for a re-measure only when the blank page does not match the chapter: $label',
    ({ totalCols, hasBlankPage, isDesktop, outOfBalance }) => {
      expect(isBlankPageOutOfBalance(totalCols, hasBlankPage, isDesktop)).toBe(outOfBalance);
    }
  );
});
