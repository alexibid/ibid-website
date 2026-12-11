import { PLATFORM_ID } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { I18nService } from '../../../../infrastructure/services/i18n.service';
import { ErrorType, UiErrorService } from '../../../../infrastructure/services/ui-error.service';
import { CONTENT_READ_REPOSITORY } from '../../../../infrastructure/tokens/content-repository.token';
import { createMockContentReadRepository } from '../../../../../mocks/i18n.mock';
import { GlobalAlertComponent } from './global-alert';

describe('GlobalAlertComponent', () => {
  let fixture: ComponentFixture<GlobalAlertComponent>;
  let i18n: I18nService;
  let uiError: UiErrorService;

  beforeEach(async () => {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.setAttribute('open', '');
      }
    });
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.removeAttribute('open');
      }
    });
    await TestBed.configureTestingModule({
      imports: [GlobalAlertComponent],
      providers: [
        { provide: PLATFORM_ID, useValue: 'browser' },
        { provide: CONTENT_READ_REPOSITORY, useValue: createMockContentReadRepository() }
      ]
    }).compileComponents();

    i18n = TestBed.inject(I18nService);
    uiError = TestBed.inject(UiErrorService);
    fixture = TestBed.createComponent(GlobalAlertComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
    document.cookie = 'ibid-lang=; path=/; max-age=0';
    TestBed.resetTestingModule();
  });

  function readDialog(): { title: string; message: string; closeLabel: string } | null {
    const root = fixture.nativeElement;
    if (!(root instanceof HTMLElement)) {
      return null;
    }
    const dialog = root.querySelector('.global-alert');
    if (!dialog) {
      return null;
    }
    return {
      title: dialog.querySelector('h2')?.textContent?.trim() ?? '',
      message: dialog.querySelector('p')?.textContent?.trim() ?? '',
      closeLabel: dialog.querySelector('button')?.textContent?.trim() ?? ''
    };
  }

  it('should display localized network, server, and generic error alerts in de and fr without English fallback', () => {
    const errorTypes: Exclude<ErrorType, null>[] = ['error-network', 'error-server', 'error-generic', 'not-found'];

    for (const errorType of errorTypes) {
      i18n.setLanguage('en');
      uiError.showError(errorType);
      fixture.detectChanges();
      const enDialog = readDialog();

      i18n.setLanguage('de');
      fixture.detectChanges();
      expect(i18n.currentLangCode()).toBe('de');
      const deDialog = readDialog();
      expect(deDialog).not.toBeNull();
      expect(deDialog?.title).not.toBe('');
      expect(deDialog?.message).not.toBe('');
      expect(deDialog?.message).not.toBe(enDialog?.message);
      expect(deDialog?.closeLabel).not.toBe('');
      expect(deDialog?.closeLabel).not.toBe(enDialog?.closeLabel);

      i18n.setLanguage('fr');
      fixture.detectChanges();
      expect(i18n.currentLangCode()).toBe('fr');
      const frDialog = readDialog();
      expect(frDialog).not.toBeNull();
      expect(frDialog?.closeLabel).toBe('Fermer');
      expect(frDialog?.message).not.toBe(enDialog?.message);
    }
  });

  it('should render nothing when error state is null or dismissed', () => {
    expect(readDialog()).toBeNull();

    i18n.setLanguage('fr');
    uiError.showError('error-generic');
    fixture.detectChanges();
    expect(readDialog()).not.toBeNull();

    const button = fixture.nativeElement instanceof HTMLElement
      ? fixture.nativeElement.querySelector('button')
      : null;
    button?.click();
    fixture.detectChanges();
    expect(readDialog()).toBeNull();
  });

  it('should name the dialog by its title and message, close on Escape and give the focus back to the opener', () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();

    uiError.showError('error-generic');
    fixture.detectChanges();
    const dialog = fixture.nativeElement.querySelector('.global-alert');
    const textOf = (attribute: string): string | undefined =>
      document.getElementById(dialog.getAttribute(attribute))?.textContent?.trim();

    expect(dialog.open).toBe(true);
    expect(dialog.getAttribute('role')).toBe('alertdialog');
    expect(textOf('aria-labelledby')).toBe(dialog.querySelector('h2').textContent.trim());
    expect(textOf('aria-describedby')).toBe(dialog.querySelector('p').textContent.trim());

    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    fixture.detectChanges();

    expect(readDialog()).toBeNull();
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });
});
