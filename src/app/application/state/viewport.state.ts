import { Injectable, OnDestroy, inject, signal } from '@angular/core';
import { BROWSER_ENVIRONMENT } from '../tokens/browser.tokens';

@Injectable({
  providedIn: 'root'
})
export class ViewportState implements OnDestroy {
  private readonly environment = inject(BROWSER_ENVIRONMENT);
  private readonly unsubscribeResize: () => void;

  public readonly isDesktop = signal<boolean>(true);

  constructor() {
    this.isDesktop.set(this.environment.isDesktop());
    this.unsubscribeResize = this.environment.subscribeViewportResize(
      () => this.isDesktop.set(this.environment.isDesktop())
    );
  }

  ngOnDestroy(): void {
    this.unsubscribeResize();
  }
}
