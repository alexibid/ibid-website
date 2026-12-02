import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, Signal, effect, inject, signal } from '@angular/core';
import { I18nService } from '../../infrastructure/services/i18n.service';

const USER_INPUT_EVENTS: readonly string[] = ['pointerdown', 'touchstart', 'touchmove', 'wheel', 'keydown'];

@Injectable({ providedIn: 'root' })
export class CoverAutoOpenState {
  private readonly i18n = inject(I18nService);
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly pending = signal<boolean>(true);
  private hasSeenLanguage = false;

  public readonly isPending: Signal<boolean> = this.pending.asReadonly();

  constructor() {
    effect(() => {
      this.i18n.currentLangCode();
      this.cancelOnLanguageChange();
    });
  }

  public cancel(): void {
    this.pending.set(false);
  }

  public finish(): void {
    this.pending.set(false);
  }

  public listenForUserInput(): () => void {
    if (!this.isBrowser) return () => undefined;
    const onInput = (): void => this.cancel();
    USER_INPUT_EVENTS.forEach((name) => this.document.addEventListener(name, onInput, { passive: true }));
    return () => USER_INPUT_EVENTS.forEach((name) => this.document.removeEventListener(name, onInput));
  }

  private cancelOnLanguageChange(): void {
    if (this.hasSeenLanguage) this.cancel();
    this.hasSeenLanguage = true;
  }
}
