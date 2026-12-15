import { splitAtSmallScreenQuery } from '../../../../mocks/frontoffice-layout-styles.mock';

const REDUCED_TOKENS = ['--text-unit', '--book-margin', '--book-width-mobile', '--book-height-mobile'];

describe('Frontoffice layout media queries', () => {
  it('should declare the reduced text and book tokens only for screens up to 375.98px', () => {
    const { inside } = splitAtSmallScreenQuery();

    for (const token of REDUCED_TOKENS) {
      expect(inside).toContain(`${token}:`);
    }
  });

  it('should keep the original book tokens outside the small screen query', () => {
    const { outside } = splitAtSmallScreenQuery();

    expect(outside).toContain('--book-margin: 1.5rem;');
    expect(outside).toContain('--book-width-mobile: min(97vw, (100lvh - 100px) * (1 / 1.95));');
    expect(outside).toContain('--book-height-mobile: min(var(--book-width-mobile) * 1.95, 100dvh - 100px);');
    expect(outside).not.toContain('--text-unit:');
  });

  it('should not reduce the book tokens in any other media query', () => {
    const { outside } = splitAtSmallScreenQuery();

    expect(outside).not.toContain('99vw');
    expect(outside).not.toContain('--book-margin: 1rem');
  });
});
