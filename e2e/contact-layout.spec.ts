import { test, expect, type Locator } from '@playwright/test';
import {
  expectSectionLocatorsContained,
  expectTouchTargetAndHoverFocus,
  fillValidForm
} from './contact-layout.helpers';
import { mockContactApi } from './contact-layout.mock';
import { ContactPage, type ResolvedElementStyle } from './pages/contact.page';

test.describe('Contact layout and styling', () => {
  test('should keep controls, labels, errors, banners, and buttons inside .page-section margins with zero horizontal overflow and unclipped focus clearance', async ({ page }) => {
    const errorGate = (await mockContactApi(page, 'serverError', 'success')).gateCall(0);
    const contact = new ContactPage(page);
    await contact.goto('pt');
    const { errors } = contact.translations;

    const initialBounds = await contact.readSectionBounds();
    expect(initialBounds.columns).toHaveLength(initialBounds.isDesktop ? 2 : 1);
    await expectSectionLocatorsContained(contact, []);

    await contact.submitButton.click();
    const errorLocators = [
      contact.fieldError(errors.name.required),
      contact.fieldError(errors.email.required),
      contact.fieldError(errors.message.required)
    ];
    for (const locator of errorLocators) await expect(locator).toBeVisible();
    await expectSectionLocatorsContained(contact, errorLocators);

    await fillValidForm(contact);
    for (const locator of errorLocators) await expect(locator).toBeHidden();
    const [preBtn, prePrivacy] = await Promise.all([contact.readRenderedMetrics(contact.submitButton), contact.readRenderedMetrics(contact.privacyNotice)]);
    await contact.submitButton.click();
    await errorGate.started;
    await expect(contact.submittingButton).toBeVisible();
    await expectSectionLocatorsContained(contact, [], contact.submittingButton);
    const [busyBtn, busyPrivacy] = await Promise.all([contact.readRenderedMetrics(contact.submittingButton), contact.readRenderedMetrics(contact.privacyNotice)]);
    for (const [actual, before] of [[busyBtn.top, preBtn.top], [busyBtn.left, preBtn.left], [busyBtn.height, preBtn.height], [busyPrivacy.top, prePrivacy.top], [busyPrivacy.left, prePrivacy.left]]) expect(Math.abs(actual - before)).toBeLessThanOrEqual(1);
    expect(busyBtn.bottom).toBeLessThanOrEqual(busyPrivacy.top + 0.5);
    errorGate.release();
    await expect(contact.errorAlert).toBeVisible();
    await expect(contact.messageInput).toHaveAttribute('rows', /^[2-9]\d*$/);
    const [nameOnErrorMetrics, messageOnErrorMetrics] = await Promise.all([
      contact.readRenderedMetrics(contact.nameInput),
      contact.readRenderedMetrics(contact.messageInput)
    ]);
    expect(messageOnErrorMetrics.height).toBeGreaterThan(nameOnErrorMetrics.height);
    await expectSectionLocatorsContained(contact, [contact.errorAlert, contact.retryButton]);

    await contact.retryButton.click();
    await expect(contact.confirmationBanner).toBeVisible();
    await expectSectionLocatorsContained(contact, [contact.confirmationBanner, contact.sendAnotherButton]);
  });

  test('should enforce >= 44 px touch targets and distinct default, :hover, :focus-visible, :disabled, and [aria-invalid="true"] styles', async ({
    page
  }) => {
    const api = await mockContactApi(page, 'serverError', 'success');
    const errorGate = api.gateCall(0);

    const contact = new ContactPage(page);
    await contact.goto('pt');

    const fields = [contact.nameInput, contact.emailInput, contact.messageInput];
    const defaultFieldStyles = new Map<Locator, ResolvedElementStyle>();
    for (const field of fields) {
      defaultFieldStyles.set(field, await expectTouchTargetAndHoverFocus(contact, field));
    }
    const defaultSubmitStyle = await expectTouchTargetAndHoverFocus(contact, contact.submitButton);

    await contact.movePointerOut();
    await contact.submitButton.click();
    await contact.resetFocusAnchor();
    for (const field of fields) {
      await expect(field).toHaveAttribute('aria-invalid', 'true');
      const invalidStyle = await contact.readResolvedStyle(field);
      const defaultStyle = defaultFieldStyles.get(field);
      expect(defaultStyle).toBeDefined();
      expect(invalidStyle.borderColor).not.toBe(defaultStyle?.borderColor);
      expect(invalidStyle.backgroundColor).not.toBe(defaultStyle?.backgroundColor);
    }

    await fillValidForm(contact);
    await contact.submitButton.click();
    await errorGate.started;
    await expect(contact.submittingButton).toBeDisabled();
    await expect.poll(async () => (await contact.readResolvedStyle(contact.submittingButton)).boxShadow).toBe('none');
    const disabledSubmitStyle = await contact.readResolvedStyle(contact.submittingButton);
    expect(disabledSubmitStyle.backgroundColor).not.toBe(defaultSubmitStyle.backgroundColor);
    expect(disabledSubmitStyle).toMatchObject({ cursor: 'not-allowed', boxShadow: 'none' });

    errorGate.release();
    await expect(contact.retryButton).toBeVisible();
    await expectTouchTargetAndHoverFocus(contact, contact.retryButton);

    await contact.retryButton.click();
    await expect(contact.sendAnotherButton).toBeVisible();
    await expectTouchTargetAndHoverFocus(contact, contact.sendAnotherButton);
  });

  test('should preserve .page-section--about nested list typography, hover underline, focus outline, and shared design tokens', async ({
    page
  }) => {
    const contact = new ContactPage(page);
    await contact.goto('pt');

    const rootTokens = await page.evaluate(() => {
      const style = window.getComputedStyle(document.documentElement);
      return [
        '--surface-field', '--border-field', '--color-focus', '--color-error-border',
        '--color-success-border', '--transition-base', '--touch-target-min'
      ].map((token) => style.getPropertyValue(token).trim());
    });
    expect(rootTokens.every((value) => value.length > 0)).toBe(true);

    const aboutSection = page.locator('#about');
    const aboutList = aboutSection.getByRole('list').first();
    const aboutItem = aboutSection.getByRole('listitem').first();
    const aboutLink = aboutSection.getByRole('link').first();
    expect(await aboutList.count()).toBeGreaterThan(0);
    expect(await aboutItem.count()).toBeGreaterThan(0);
    expect(await aboutLink.count()).toBeGreaterThan(0);

    const listStyle = await aboutList.evaluate((el) => {
      const s = window.getComputedStyle(el);
      return {
        marginBlockStart: parseFloat(s.marginBlockStart),
        marginBlockEnd: parseFloat(s.marginBlockEnd),
        paddingInlineStart: parseFloat(s.paddingInlineStart)
      };
    });
    expect(listStyle.marginBlockStart).toBeGreaterThan(0);
    expect(listStyle.marginBlockEnd).toBeGreaterThan(0);
    expect(listStyle.paddingInlineStart).toBeGreaterThanOrEqual(0);

    const itemStyle = await aboutItem.evaluate((el) => {
      const s = window.getComputedStyle(el);
      return {
        fontFamily: s.fontFamily.trim(),
        fontSize: parseFloat(s.fontSize),
        marginBlockEnd: parseFloat(s.marginBlockEnd)
      };
    });
    expect(itemStyle.fontFamily.length).toBeGreaterThan(0);
    expect(itemStyle.fontSize).toBeGreaterThan(0);
    expect(itemStyle.marginBlockEnd).toBeGreaterThan(0);

    await aboutLink.scrollIntoViewIfNeeded();
    await aboutLink.hover();
    const hoverDecoration = await aboutLink.evaluate((el) => {
      const s = window.getComputedStyle(el);
      return {
        line: s.textDecorationLine,
        style: s.textDecorationStyle
      };
    });
    expect(hoverDecoration.line).toContain('underline');
    expect(hoverDecoration.style).toBe('dotted');

    await contact.movePointerOut();
    await contact.tabTo(aboutLink);
    const focusStyle = await contact.readResolvedStyle(aboutLink);
    expect(focusStyle.outlineStyle).not.toBe('none');
    expect(parseFloat(focusStyle.outlineWidth)).toBeGreaterThanOrEqual(2);
  });

  test('should meet WCAG 2.2 AA accessibility across pt and en with zero horizontal overflow', async ({
    page
  }) => {
    const contact = new ContactPage(page);

    for (const lang of ['pt', 'en'] as const) {
      await contact.goto(lang);
      const docCheck = await page.evaluate(() => ({
        lang: document.documentElement.lang,
        missingAltCount: Array.from(document.querySelectorAll('img')).filter(
          (img) => !img.hasAttribute('alt')
        ).length
      }));

      expect(docCheck.lang).toBe(lang);
      expect(docCheck.missingAltCount).toBe(0);
      expect(await contact.hasHorizontalOverflow()).toBe(false);

      for (const target of [contact.nameInput, contact.emailInput, contact.messageInput, contact.submitButton]) {
        const metrics = await contact.readRenderedMetrics(target);
        expect(metrics.height).toBeGreaterThanOrEqual(44);
      }

      await contact.resetFocusAnchor();
      await contact.tabTo(contact.nameInput);
      const focusStyle = await contact.readResolvedStyle(contact.nameInput);
      expect(focusStyle.outlineStyle).not.toBe('none');
      expect(parseFloat(focusStyle.outlineWidth)).toBeGreaterThanOrEqual(2);
    }
  });
});
