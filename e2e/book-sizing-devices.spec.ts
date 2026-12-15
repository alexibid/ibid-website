import { test, expect, type Page } from '@playwright/test';
import { ContactPage } from './pages/contact.page';

const SMALL_SCREEN_MAX_WIDTH = 375.98;
const PIXEL_TOLERANCE = 2;

interface BookSizing {
  readonly textUnit: number;
  readonly bookMargin: number;
  readonly bookWidth: number;
}

function expectedSizing(width: number, height: number): BookSizing {
  const usableHeight = height - 100;
  if (width <= SMALL_SCREEN_MAX_WIDTH) {
    return { textUnit: 14, bookMargin: 16, bookWidth: Math.min(0.99 * width, usableHeight / 1.75) };
  }
  const bookWidth =
    width < 768
      ? Math.min(0.97 * width, usableHeight / 1.95)
      : Math.min(0.98 * width, usableHeight * 1.3071895425);
  return { textUnit: 16, bookMargin: 24, bookWidth };
}

async function measureSizing(page: Page, widthVariable: string): Promise<BookSizing> {
  return page.evaluate((variable) => {
    const layout = document.querySelector('.frontoffice-layout');
    if (!layout) throw new Error('The frontoffice layout is missing.');
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;visibility:hidden;height:0;';
    layout.appendChild(probe);
    const read = (property: string, token: string): number => {
      probe.style.setProperty(property, token);
      const value = parseFloat(getComputedStyle(probe).getPropertyValue(property));
      probe.style.removeProperty(property);
      return value;
    };
    const sizing = {
      textUnit: read('font-size', 'var(--text-unit)'),
      bookMargin: read('width', 'var(--book-margin)'),
      bookWidth: read('width', `var(${variable})`)
    };
    probe.remove();
    return sizing;
  }, widthVariable);
}

test.describe('Book sizing on every device', () => {
  test('should keep the original text unit, margin and book width except on the smallest phones', async ({
    page
  }) => {
    const contact = new ContactPage(page);
    await contact.goto('pt');
    const viewport = page.viewportSize();
    if (!viewport) throw new Error('The viewport size is unknown.');
    const widthVariable = viewport.width < 768 ? '--book-width-mobile' : '--book-width-desktop';

    const measured = await measureSizing(page, widthVariable);
    const expected = expectedSizing(viewport.width, viewport.height);

    expect(measured.textUnit).toBeCloseTo(expected.textUnit, 1);
    expect(measured.bookMargin).toBeCloseTo(expected.bookMargin, 1);
    expect(Math.abs(measured.bookWidth - expected.bookWidth)).toBeLessThanOrEqual(PIXEL_TOLERANCE);
  });
});
