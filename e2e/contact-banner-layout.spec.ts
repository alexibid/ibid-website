import { test, expect } from '@playwright/test';
import { CONTACT_JOURNEY_FIXTURES } from '../src/mocks/contact-journey.mock';
import { expectReadableInColumn, fillValidForm } from './contact-layout.helpers';
import { mockContactApi } from './contact-layout.mock';
import { ContactPage } from './pages/contact.page';

test.describe('Contact banner and reduced-motion layout', () => {
  test('should render validation errors on a single line without overlapping labels or submit button and keep banners readable without cut-off text', async ({
    page
  }) => {
    await mockContactApi(page, 'serverError', 'success');
    const contact = new ContactPage(page);
    await contact.goto('pt');
    const { errors, 'submission-errors': submissionErrors } = contact.translations;

    await contact.submitButton.click();
    const nameError = contact.fieldError(errors.name.required);
    const emailError = contact.fieldError(errors.email.required);
    const messageError = contact.fieldError(errors.message.required);
    await expect(nameError).toBeVisible();
    await expect(emailError).toBeVisible();
    await expect(messageError).toBeVisible();

    const bounds = await contact.readSectionBounds();
    const [nameMetrics, nameErrMetrics, emailLblMetrics] = await Promise.all([
      contact.readRenderedMetrics(contact.nameInput),
      contact.readRenderedMetrics(nameError),
      contact.readRenderedMetrics(contact.emailLabel)
    ]);
    const [emailMetrics, emailErrMetrics, messageLblMetrics] = await Promise.all([
      contact.readRenderedMetrics(contact.emailInput),
      contact.readRenderedMetrics(emailError),
      contact.readRenderedMetrics(contact.messageLabel)
    ]);
    const [messageMetrics, messageErrMetrics, submitMetrics] = await Promise.all([
      contact.readRenderedMetrics(contact.messageInput),
      contact.readRenderedMetrics(messageError),
      contact.readRenderedMetrics(contact.submitButton)
    ]);

    for (const errMetrics of [nameErrMetrics, emailErrMetrics, messageErrMetrics]) {
      expect(errMetrics.lineCount).toBe(1);
      expect(errMetrics.height).toBeLessThanOrEqual(errMetrics.lineHeight * 1.3);
      expectReadableInColumn(errMetrics, bounds);
    }

    expect(nameMetrics.bottom).toBeLessThanOrEqual(nameErrMetrics.top + 0.5);
    expect(nameErrMetrics.bottom).toBeLessThanOrEqual(emailLblMetrics.top + 0.5);
    expect(emailMetrics.bottom).toBeLessThanOrEqual(emailErrMetrics.top + 0.5);
    expect(emailErrMetrics.bottom).toBeLessThanOrEqual(messageLblMetrics.top + 0.5);
    expect(messageMetrics.bottom).toBeLessThanOrEqual(messageErrMetrics.top + 0.5);
    expect(messageErrMetrics.bottom).toBeLessThanOrEqual(submitMetrics.top + 0.5);

    await contact.emailInput.fill(CONTACT_JOURNEY_FIXTURES.typed.invalidEmail);
    await contact.emailInput.press('Tab');
    const invalidEmailError = contact.fieldError(errors.email.invalid);
    await expect(invalidEmailError).toBeVisible();
    const invalidEmailMetrics = await contact.readRenderedMetrics(invalidEmailError);
    expect(invalidEmailMetrics.lineCount).toBe(1);
    expectReadableInColumn(invalidEmailMetrics, bounds);
    expect(invalidEmailMetrics.bottom).toBeLessThanOrEqual(messageLblMetrics.top + 0.5);

    await fillValidForm(contact);
    await contact.submitButton.click();
    await expect(contact.errorAlert).toBeVisible();
    await expect(contact.errorAlert).toContainText(submissionErrors.server);
    expectReadableInColumn(await contact.readRenderedMetrics(contact.errorAlert), await contact.readSectionBounds());

    await contact.messageInput.fill('');
    await contact.messageInput.press('Tab');
    const bannerMessageError = contact.fieldError(errors.message.required);
    await expect(bannerMessageError).toBeVisible();
    const [bannerMsgMetrics, bannerMsgErrMetrics, bannerSubmitMetrics] = await Promise.all([
      contact.readRenderedMetrics(contact.messageInput),
      contact.readRenderedMetrics(bannerMessageError),
      contact.readRenderedMetrics(contact.submitButton)
    ]);
    expectReadableInColumn(bannerMsgErrMetrics, await contact.readSectionBounds());
    expect(bannerMsgMetrics.bottom).toBeLessThanOrEqual(bannerMsgErrMetrics.top + 0.5);
    expect(bannerMsgErrMetrics.bottom).toBeLessThanOrEqual(bannerSubmitMetrics.top + 0.5);
    await contact.messageInput.fill(CONTACT_JOURNEY_FIXTURES.typed.message);

    await contact.submitButton.click();
    await expect(contact.confirmationBanner).toBeVisible();
    await expect(contact.confirmationBanner).toContainText(contact.translations['success-title']);
    await expect(contact.confirmationBanner).toContainText(contact.translations['success-message']);
    expectReadableInColumn(
      await contact.readRenderedMetrics(contact.confirmationBanner),
      await contact.readSectionBounds()
    );
  });

  test('should disable button and field transitions and hover transforms, keep scroll-behavior auto, and scroll instantly to confirmation under emulated prefers-reduced-motion: reduce', async ({
    page
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const api = await mockContactApi(page, 'serverError', 'success');
    const successGate = api.gateCall(1);
    const contact = new ContactPage(page);
    await contact.goto('pt');

    for (const control of [contact.nameInput, contact.emailInput, contact.messageInput, contact.submitButton]) {
      const style = await contact.readResolvedStyle(control);
      expect(style.transitionDuration).toBe('0s');
    }

    await contact.submitButton.hover();
    const hoveredSubmitStyle = await contact.readResolvedStyle(contact.submitButton);
    expect(hoveredSubmitStyle.transitionDuration).toBe('0s');
    expect(hoveredSubmitStyle.transform).toBe('none');

    await fillValidForm(contact);
    await contact.submitButton.click();
    await expect(contact.retryButton).toBeVisible();
    expect((await contact.readResolvedStyle(contact.retryButton)).transitionDuration).toBe('0s');

    await contact.retryButton.click();
    await successGate.started;
    expect(await contact.offsetHostScrollWithProbe()).toBeGreaterThan(0);
    successGate.release();

    await expect(contact.confirmationBanner).toBeVisible();
    await expect(contact.confirmationBanner).toBeFocused();
    await expect(contact.confirmationBanner).toBeInViewport();
    await expect(contact.sendAnotherButton).toBeVisible();
    expect((await contact.readResolvedStyle(contact.sendAnotherButton)).transitionDuration).toBe('0s');

    const scrollState = await contact.readScrollState();
    expect([
      scrollState.documentScrollBehavior,
      scrollState.bookPagesScrollBehavior,
      scrollState.hostScrollBehavior,
      scrollState.bannerScrollBehavior
    ]).toEqual(['auto', 'auto', 'auto', 'auto']);
    expect(scrollState.hostScrollLeft).toBe(0);
    expect(scrollState.scrollToCalls).toContainEqual(expect.objectContaining({ left: 0, behavior: 'instant' }));
    expect(scrollState.scrollToCalls).not.toContainEqual(expect.objectContaining({ behavior: 'smooth' }));
  });
});
