import { expect, type Locator } from '@playwright/test';
import { CONTACT_JOURNEY_FIXTURES } from '../src/mocks/contact-journey.mock';
import type {
  ContactPage,
  ContactSectionBounds,
  RenderedElementMetrics,
  ResolvedElementStyle
} from './pages/contact.page';

export async function fillValidForm(contact: ContactPage): Promise<void> {
  const { typed } = CONTACT_JOURNEY_FIXTURES;
  await contact.nameInput.fill(typed.name);
  await contact.emailInput.fill(typed.email);
  await contact.messageInput.fill(typed.message);
}

export function expectInsideColumn(metrics: RenderedElementMetrics, bounds: ContactSectionBounds): void {
  const fitsColumn = bounds.columns.some(
    (col) =>
      metrics.left >= col.left - 0.5 &&
      metrics.right <= col.right + 0.5 &&
      metrics.top >= col.top - 0.5 &&
      metrics.bottom <= col.bottom + 0.5
  );
  expect(fitsColumn).toBe(true);
}

export function expectWithinSectionAndClearance(metrics: RenderedElementMetrics, bounds: ContactSectionBounds): void {
  expect(metrics.width).toBeGreaterThan(0);
  expect(metrics.height).toBeGreaterThan(0);
  expect(metrics.left).toBeGreaterThanOrEqual(bounds.section.left - 0.5);
  expect(metrics.right).toBeLessThanOrEqual(bounds.section.right + 0.5);
  expect(metrics.top).toBeGreaterThanOrEqual(bounds.section.top - 0.5);
  expect(metrics.bottom).toBeLessThanOrEqual(bounds.section.bottom + 0.5);
  expect(metrics.left - bounds.host.left).toBeGreaterThanOrEqual(4);
  expect(bounds.host.right - metrics.right).toBeGreaterThanOrEqual(4);
  expect(metrics.top - bounds.host.top).toBeGreaterThanOrEqual(4);
  expect(bounds.host.bottom - metrics.bottom).toBeGreaterThanOrEqual(4);
  expect(metrics.left - bounds.form.left).toBeGreaterThanOrEqual(3.5);
  expect(bounds.form.right - metrics.right).toBeGreaterThanOrEqual(3.5);
  expectInsideColumn(metrics, bounds);
}

export function expectReadableInColumn(metrics: RenderedElementMetrics, bounds: ContactSectionBounds): void {
  expect(metrics.clientRectCount).toBe(1);
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
  expect(metrics.scrollHeight).toBeLessThanOrEqual(metrics.clientHeight + 1);
  expectInsideColumn(metrics, bounds);
}

export async function expectSectionLocatorsContained(
  contact: ContactPage,
  extraLocators: readonly Locator[],
  activeButton: Locator = contact.submitButton
): Promise<void> {
  expect(await contact.hasHorizontalOverflow()).toBe(false);
  const bounds = await contact.readSectionBounds();
  const baseLocators = [
    contact.nameLabel, contact.nameInput, contact.emailLabel, contact.emailInput,
    contact.messageLabel, contact.messageInput, activeButton, contact.privacyNotice
  ];
  for (const locator of [...baseLocators, ...extraLocators]) {
    expectWithinSectionAndClearance(await contact.readRenderedMetrics(locator), bounds);
  }
}

export async function expectTouchTargetAndHoverFocus(contact: ContactPage, target: Locator): Promise<ResolvedElementStyle> {
  const metrics = await contact.readRenderedMetrics(target);
  expect(metrics.height).toBeGreaterThanOrEqual(44);

  const defaultStyle = await contact.readResolvedStyle(target);
  await target.hover();
  await expect.poll(async () => {
    const hoverStyle = await contact.readResolvedStyle(target);
    return (
      hoverStyle.borderColor !== defaultStyle.borderColor ||
      hoverStyle.backgroundColor !== defaultStyle.backgroundColor
    );
  }).toBe(true);

  await contact.movePointerOut();
  await contact.resetFocusAnchor();
  await contact.tabTo(target);
  const focusStyle = await contact.readResolvedStyle(target);
  expect(focusStyle.outlineStyle).not.toBe('none');
  expect(parseFloat(focusStyle.outlineWidth)).toBeGreaterThanOrEqual(2);
  expect(
    focusStyle.outlineStyle !== defaultStyle.outlineStyle ||
      focusStyle.outlineColor !== defaultStyle.outlineColor ||
      focusStyle.boxShadow !== defaultStyle.boxShadow
  ).toBe(true);

  return defaultStyle;
}
