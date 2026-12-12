import { EXIT_SECTION_ORDER_ROWS, createExitSection } from '../../../mocks/exit-sections.mock';
import { sortExitSections } from './exit-sections.utils';

describe('sortExitSections', () => {
  it('should put the contact form first, then the about page and the back cover', () => {
    const sorted = sortExitSections(EXIT_SECTION_ORDER_ROWS.shuffled.map(createExitSection));

    expect(sorted.map((section) => section.metadata?.location)).toEqual(EXIT_SECTION_ORDER_ROWS.ordered);
  });

  it('should keep the sections it does not know after those it knows, in their input order, without changing the input', () => {
    const input = EXIT_SECTION_ORDER_ROWS.withUnknown.map(createExitSection);
    const snapshot = [...input];

    const sorted = sortExitSections(input);

    expect(sorted.map((section) => section.id)).toEqual(EXIT_SECTION_ORDER_ROWS.unknownLast);
    expect(input).toEqual(snapshot);
  });
});
