import { PLATFORM_ID, Injectable, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { PagePrefetchService } from '../../infrastructure/services/page-prefetch.service';
import { BROWSER_ENVIRONMENT } from '../tokens/browser.tokens';
import { afterPageLoadIdle } from './page-idle';

@Injectable({ providedIn: 'root' })
export class PageAheadState {
  private readonly prefetch = inject(PagePrefetchService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly environment = inject(BROWSER_ENVIRONMENT);

  private idle: Promise<void> | undefined;
  private epoch = 0;

  public request(urls: readonly string[]): void {
    if (!this.isBrowser) return;
    const requestEpoch = ++this.epoch;
    void this.whenIdle().then(() => {
      if (requestEpoch === this.epoch) this.prefetch.sync(urls);
    });
  }

  public cancel(): void {
    this.epoch++;
    this.prefetch.cancelAll();
  }

  private whenIdle(): Promise<void> {
    this.idle ??= afterPageLoadIdle(this.environment);
    return this.idle;
  }
}
