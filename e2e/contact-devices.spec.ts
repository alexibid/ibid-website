import { test, expect } from '@playwright/test';
import {
  CONTACT_LANGUAGES,
  expectClearOfNeighbourColumns,
  expectFullyVisibleWithoutScrolling,
  expectInsideFormColumn,
  expectNoticeLines,
  expectTextareaFiveRows,
  openContactIn,
  recaptchaNotice,
  translatedLocators
} from './contact-devices.helpers';
import { ContactPage } from './pages/contact.page';

test.describe('Contact form on every device', () => {
  test('should keep every control and notice inside the page that holds the form and clear of the neighbouring page', async ({
    page
  }) => {
    const contact = new ContactPage(page);
    await openContactIn(contact, 'pt');
    const bounds = await contact.readSectionBounds();

    for (const locator of translatedLocators(page, 'pt')) {
      const metrics = await contact.readRenderedMetrics(locator);
      expectInsideFormColumn(metrics, bounds);
      expectClearOfNeighbourColumns(metrics, bounds);
    }
    expect(await contact.hasHorizontalOverflow()).toBe(false);
  });

  test('should show the whole form with the submit button on a single page without scrolling the book', async ({
    page
  }) => {
    const contact = new ContactPage(page);
    await openContactIn(contact, 'pt');

    await expectFullyVisibleWithoutScrolling(page, contact.submitButton);
    await expectFullyVisibleWithoutScrolling(page, recaptchaNotice(contact));
    const bounds = await contact.readSectionBounds();
    const submit = await contact.readRenderedMetrics(contact.submitButton);
    expect(bounds.columns.filter((col) => submit.left >= col.left - 0.5 && submit.right <= col.right + 0.5)).toHaveLength(1);
  });

  test('should render the message textarea with exactly five text rows', async ({ page }) => {
    const contact = new ContactPage(page);
    await openContactIn(contact, 'pt');

    await expectTextareaFiveRows(contact.messageInput);
  });

  for (const lang of CONTACT_LANGUAGES) {
    test(`should render the privacy and reCAPTCHA notices on one line, two on short phones, inside the form page in ${lang}`, async ({
      page
    }) => {
      const contact = new ContactPage(page);
      await openContactIn(contact, lang);
      const bounds = await contact.readSectionBounds();
      const [name, email, message, submit, privacy, recaptcha] = translatedLocators(page, lang);

      for (const control of [name, email, message, submit]) {
        expectInsideFormColumn(await contact.readRenderedMetrics(control), bounds);
      }
      for (const notice of [privacy, recaptcha]) {
        const metrics = await contact.readRenderedMetrics(notice);
        expectNoticeLines(page, metrics);
        expectInsideFormColumn(metrics, bounds);
        expectClearOfNeighbourColumns(metrics, bounds);
      }
      await expect(recaptcha).toBeVisible();
    });
  }
});
