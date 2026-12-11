import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { environment } from '../../../environments/environment';

export type ConsentChoice = 'accepted' | 'declined';

const STORAGE_KEY = 'ibid-analytics-consent';
const GTAG_URL = 'https://www.googletagmanager.com/gtag/js';

function isConsentChoice(value: unknown): value is ConsentChoice {
  return value === 'accepted' || value === 'declined';
}

@Injectable({ providedIn: 'root' })
export class AnalyticsConsentService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly document = inject(DOCUMENT);
  private readonly measurementId = environment.analyticsMeasurementId;
  private sendCommand: (...command: readonly unknown[]) => void = () => undefined;
  private started = false;

  public readonly isNoticeOpen = signal(false);

  public start(): void {
    if (!this.isBrowser || !this.measurementId || this.started) return;
    this.started = true;
    this.installGtag();
    const stored = this.readChoice();
    if (stored) this.applyChoice(stored);
    else this.isNoticeOpen.set(true);
  }

  public choose(choice: ConsentChoice): void {
    this.storeChoice(choice);
    this.applyChoice(choice);
    this.isNoticeOpen.set(false);
  }

  public reopenNotice(): void {
    if (this.isBrowser && this.measurementId) this.isNoticeOpen.set(true);
  }

  private installGtag(): void {
    const dataLayer: unknown[] = [];
    Object.assign(this.document.defaultView ?? {}, { dataLayer });
    this.sendCommand = (...command: readonly unknown[]) => {
      dataLayer.push(command);
    };
    this.sendCommand('consent', 'default', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied'
    });
    this.sendCommand('js', new Date());
    this.sendCommand('config', this.measurementId);
    const script = this.document.createElement('script');
    script.async = true;
    script.src = `${GTAG_URL}?id=${this.measurementId}`;
    this.document.head.appendChild(script);
  }

  private applyChoice(choice: ConsentChoice): void {
    const analyticsStorage = choice === 'accepted' ? 'granted' : 'denied';
    this.sendCommand('consent', 'update', { analytics_storage: analyticsStorage });
  }

  private readChoice(): ConsentChoice | undefined {
    try {
      const value = this.document.defaultView?.localStorage.getItem(STORAGE_KEY);
      return isConsentChoice(value) ? value : undefined;
    } catch {
      return undefined;
    }
  }

  private storeChoice(choice: ConsentChoice): void {
    try {
      this.document.defaultView?.localStorage.setItem(STORAGE_KEY, choice);
    } catch {
      return;
    }
  }
}
