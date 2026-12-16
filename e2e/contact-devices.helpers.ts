import { expect, type Locator, type Page } from '@playwright/test';
import { CONTACT_I18N } from '../src/app/domain/constants/contact-i18n';
import type { SupportedLanguage } from '../src/app/domain/constants/languages';
import type {
  ContactPage,
  ContactSectionBounds,
  RenderedElementMetrics
} from './pages/contact.page';

const TEXTAREA_ROWS = 5;
const LAYOUT_TOLERANCE = 0.5;
const DESKTOP_MIN_WIDTH = 768;
const SHORT_PHONE_MAX_HEIGHT = 725;
const SHORT_PHONE_NOTICE_LINES = 2;

export const CONTACT_LANGUAGES: readonly SupportedLanguage[] = ['pt', 'en', 'es', 'fr', 'de'];

export function recaptchaNotice(contact: ContactPage): Locator {
  return contact.form.locator('.contact-recaptcha');
}

export async function openContactIn(contact: ContactPage, lang: SupportedLanguage): Promise<void> {
  await contact.goto('pt');
  if (lang === 'pt') return;
  await contact.page.getByRole('button', { name: 'Definições', exact: true }).click();
  await contact.languageOption(lang).click();
  const privacyText = CONTACT_I18N[lang]['privacy-notice'];
  await contact.page.getByText(privacyText, { exact: true }).waitFor({ state: 'visible' });
}

export function translatedLocators(page: Page, lang: SupportedLanguage): readonly Locator[] {
  const copy = CONTACT_I18N[lang];
  const form = page.getByRole('form');
  return [
    form.getByLabel(copy.name, { exact: true }),
    form.getByLabel(copy.email, { exact: true }),
    form.getByLabel(copy.message, { exact: true }),
    form.getByRole('button', { name: copy.submit, exact: true }),
    form.getByText(copy['privacy-notice'], { exact: true }),
    form.locator('.contact-recaptcha')
  ];
}

export function findFormColumn(
  bounds: ContactSectionBounds
): ContactSectionBounds['columns'][number] {
  const center = (bounds.form.left + bounds.form.right) / 2;
  const column = bounds.columns.find((col) => center >= col.left && center <= col.right);
  if (!column) throw new Error('The contact form is not inside any book column.');
  return column;
}

export function expectInsideFormColumn(
  metrics: RenderedElementMetrics,
  bounds: ContactSectionBounds
): void {
  const column = findFormColumn(bounds);
  expect(metrics.width).toBeGreaterThan(0);
  expect(metrics.left).toBeGreaterThanOrEqual(column.left - LAYOUT_TOLERANCE);
  expect(metrics.right).toBeLessThanOrEqual(column.right + LAYOUT_TOLERANCE);
}

export function expectClearOfNeighbourColumns(
  metrics: RenderedElementMetrics,
  bounds: ContactSectionBounds
): void {
  const ownColumn = findFormColumn(bounds);
  const neighbours = bounds.columns.filter((col) => col !== ownColumn);
  for (const neighbour of neighbours) {
    const overlapsHorizontally =
      metrics.left < neighbour.right - LAYOUT_TOLERANCE &&
      metrics.right > neighbour.left + LAYOUT_TOLERANCE;
    expect(overlapsHorizontally).toBe(false);
  }
}

export async function expectFullyVisibleWithoutScrolling(
  page: Page,
  target: Locator
): Promise<void> {
  const viewport = await page.evaluate(() => ({
    width: window.innerWidth,
    height: window.innerHeight
  }));
  const box = await target.boundingBox();
  expect(box).not.toBeNull();
  expect(box?.y ?? -1).toBeGreaterThanOrEqual(0);
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(viewport.height + LAYOUT_TOLERANCE);
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(viewport.width + LAYOUT_TOLERANCE);
}

export async function expectTextareaFiveRows(textarea: Locator): Promise<void> {
  await expect(textarea).toHaveAttribute('rows', String(TEXTAREA_ROWS));
  const { contentHeight, lineHeight } = await textarea.evaluate((element) => {
    const style = window.getComputedStyle(element);
    const fontSize = parseFloat(style.fontSize);
    const verticalSpace =
      parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) +
      parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
    return {
      contentHeight: element.getBoundingClientRect().height - verticalSpace,
      lineHeight: parseFloat(style.lineHeight) || fontSize * 1.2
    };
  });
  expect(Math.abs(contentHeight - TEXTAREA_ROWS * lineHeight)).toBeLessThanOrEqual(lineHeight * 0.5);
}

export function expectNoticeLines(page: Page, metrics: RenderedElementMetrics): void {
  const maxLines = isShortPhone(page) ? SHORT_PHONE_NOTICE_LINES : 1;
  expect(metrics.lineCount).toBeGreaterThanOrEqual(1);
  expect(metrics.lineCount).toBeLessThanOrEqual(maxLines);
  expect(metrics.height).toBeLessThanOrEqual(metrics.lineHeight * (maxLines + 0.5));
}

function isShortPhone(page: Page): boolean {
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('The contact device tests need a fixed viewport.');
  return viewport.width < DESKTOP_MIN_WIDTH && viewport.height <= SHORT_PHONE_MAX_HEIGHT;
}
