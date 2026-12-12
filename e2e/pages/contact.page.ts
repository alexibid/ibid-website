import type { Locator, Page } from '@playwright/test';
import { CONTACT_I18N, type ContactTranslations } from '../../src/app/domain/constants/contact-i18n';
import type { SupportedLanguage } from '../../src/app/domain/constants/languages';
import { PUBLIC_SITE_FIXTURES, type PublicSiteLanguage } from '../../src/mocks/public-site.mock';
import { offsetHostScrollWithProbe, readScrollState, type ContactScrollState } from './contact-scroll';
import {
  readRenderedMetrics,
  readResolvedStyle,
  readSectionBounds,
  type ContactSectionBounds,
  type LayoutRect,
  type RenderedElementMetrics,
  type ResolvedElementStyle
} from './contact-bounds';

export type { ContactSectionBounds, LayoutRect, RenderedElementMetrics, ResolvedElementStyle };

export const CONTACT_ROUTES: Readonly<Record<PublicSiteLanguage, string>> = PUBLIC_SITE_FIXTURES.contactRoutes;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildAllFieldErrorsPattern(lang: SupportedLanguage): RegExp {
  const { name, email, message } = CONTACT_I18N[lang].errors;
  const messages = [
    ...Object.values(name),
    ...Object.values(email),
    ...Object.values(message)
  ].map(escapeRegExp);
  return new RegExp(`^(?:${messages.join('|')})$`);
}

async function isLocatorFocused(target: Locator): Promise<boolean> {
  return target.evaluate((element) => element === document.activeElement);
}

export class ContactPage {
  private currentLang: SupportedLanguage = 'pt';

  constructor(public readonly page: Page) {}

  get lang(): SupportedLanguage {
    return this.currentLang;
  }

  get translations(): ContactTranslations {
    return CONTACT_I18N[this.currentLang];
  }

  get form(): Locator {
    return this.page.getByRole('form');
  }

  get formHeading(): Locator {
    return this.page.getByRole('heading', { level: 2 }).first();
  }

  get nameLabel(): Locator {
    return this.form.getByText(this.translations.name, { exact: true });
  }

  get emailLabel(): Locator {
    return this.form.getByText(this.translations.email, { exact: true });
  }

  get messageLabel(): Locator {
    return this.form.getByText(this.translations.message, { exact: true });
  }

  get nameInput(): Locator {
    return this.form.getByLabel(this.translations.name, { exact: true });
  }

  get emailInput(): Locator {
    return this.form.getByLabel(this.translations.email, { exact: true });
  }

  get messageInput(): Locator {
    return this.form.getByLabel(this.translations.message, { exact: true });
  }

  get submitButton(): Locator {
    return this.form.getByRole('button', { name: this.translations.submit, exact: true });
  }

  get submittingButton(): Locator {
    return this.form.getByRole('button', { name: this.translations.submitting, exact: true });
  }

  get retryButton(): Locator {
    return this.errorAlert.getByRole('button', { name: this.translations.retry, exact: true });
  }

  get sendAnotherButton(): Locator {
    return this.confirmationBanner.getByRole('button', {
      name: this.translations['send-another'],
      exact: true
    });
  }

  get languageTrigger(): Locator {
    return this.page.getByRole('button', { name: /^Change language:/i });
  }

  languageOption(lang: SupportedLanguage): Locator {
    return this.page.getByRole('button', { name: lang.toUpperCase(), exact: true });
  }

  get errorAlert(): Locator {
    return this.form.getByRole('alert');
  }

  get confirmationBanner(): Locator {
    return this.form.getByRole('region', {
      name: this.translations['success-title'],
      exact: true
    });
  }

  fieldError(text?: string | RegExp): Locator {
    if (text === undefined) {
      return this.form.getByText(buildAllFieldErrorsPattern(this.currentLang));
    }
    if (typeof text === 'string') {
      return this.form.getByText(text, { exact: true });
    }
    return this.form.getByText(text);
  }

  get privacyNotice(): Locator {
    return this.form.getByText(this.translations['privacy-notice'], { exact: true });
  }

  async goto(lang: PublicSiteLanguage = 'pt'): Promise<void> {
    this.currentLang = lang;
    await this.page.goto(CONTACT_ROUTES[lang]);
    await this.form.waitFor({ state: 'visible' });
  }

  async switchLanguage(lang: PublicSiteLanguage): Promise<void> {
    await this.languageTrigger.click();
    const option = this.languageOption(lang);
    await option.waitFor({ state: 'visible' });
    await option.click();
    this.currentLang = lang;
    await this.page.waitForURL(new RegExp(`${escapeRegExp(CONTACT_ROUTES[lang])}$`));
    await this.privacyNotice.waitFor({ state: 'visible' });
  }

  async pressTab(): Promise<void> {
    const key = this.page.context().browser()?.browserType().name() === 'webkit' ? 'Alt+Tab' : 'Tab';
    await this.page.keyboard.press(key);
  }

  async tabTo(target: Locator, maxTabs = 25): Promise<void> {
    await target.waitFor({ state: 'visible' });
    if (await isLocatorFocused(target)) {
      return;
    }
    for (let step = 0; step < maxTabs; step++) {
      await this.pressTab();
      if (await isLocatorFocused(target)) {
        return;
      }
    }
    throw new Error(`Unable to reach target element within ${maxTabs} Tab presses.`);
  }

  async hasHorizontalOverflow(): Promise<boolean> {
    const documentOverflow = await this.page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
    );
    if (documentOverflow) {
      return true;
    }
    return this.form.evaluate((formElement) => {
      const viewportWidth = window.innerWidth;
      const formRect = formElement.getBoundingClientRect();
      if (formRect.left < -1 || formRect.right > viewportWidth + 1) {
        return true;
      }
      return Array.from(formElement.children).some((child) => {
        if (!(child instanceof HTMLElement) || child.getAttribute('aria-hidden') === 'true') {
          return false;
        }
        const style = window.getComputedStyle(child);
        if (style.display === 'none' || style.visibility === 'hidden') {
          return false;
        }
        const rect = child.getBoundingClientRect();
        return (
          rect.width > 0 &&
          (rect.left < -1 ||
            rect.right > viewportWidth + 1 ||
            rect.left < formRect.left - 1 ||
            rect.right > formRect.right + 1)
        );
      });
    });
  }

  async movePointerOut(): Promise<void> {
    await this.page.mouse.move(0, 0);
  }

  async resetFocusAnchor(): Promise<void> {
    await this.formHeading.click();
  }

  readRenderedMetrics(target: Locator): Promise<RenderedElementMetrics> {
    return readRenderedMetrics(target);
  }

  readResolvedStyle(target: Locator): Promise<ResolvedElementStyle> {
    return readResolvedStyle(target);
  }

  private get host(): Locator {
    return this.page.locator('website-exit').filter({ has: this.form });
  }

  private get section(): Locator {
    return this.host.locator('.page-section').filter({ has: this.form });
  }

  readSectionBounds(): Promise<ContactSectionBounds> {
    return readSectionBounds(this.host, this.section, this.form);
  }

  offsetHostScrollWithProbe(): Promise<number> { return offsetHostScrollWithProbe(this.form); }
  readScrollState(): Promise<ContactScrollState> { return readScrollState(this.form, this.confirmationBanner); }
}
