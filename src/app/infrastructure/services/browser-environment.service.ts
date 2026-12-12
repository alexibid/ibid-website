import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import type { BrowserEnvironmentPort } from '../../domain/ports/browser-environment.port';

export const PAGE_IDLE_TIMEOUT_MS = 2000;
const DESKTOP_MIN_WIDTH = 768;
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const TURN_DURATION_PROPERTY = '--cover-turn-duration';

function afterWindowLoad(): Promise<void> {
  if (document.readyState === 'complete') return Promise.resolve();
  return new Promise((resolve) => window.addEventListener('load', () => resolve(), { once: true }));
}

function afterMainThreadIdle(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(() => resolve(), { timeout: PAGE_IDLE_TIMEOUT_MS });
      return;
    }
    setTimeout(resolve);
  });
}

@Injectable({ providedIn: 'root' })
export class BrowserEnvironmentService implements BrowserEnvironmentPort {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  viewportWidth(): number {
    return this.isBrowser ? window.innerWidth : Number.POSITIVE_INFINITY;
  }

  isDesktop(): boolean {
    return !this.isBrowser || this.viewportWidth() >= DESKTOP_MIN_WIDTH;
  }

  subscribeViewportResize(listener: () => void): () => void {
    if (!this.isBrowser) return () => undefined;
    window.addEventListener('resize', listener);
    return () => window.removeEventListener('resize', listener);
  }

  prefersReducedMotion(): boolean {
    return this.isBrowser && window.matchMedia(REDUCED_MOTION_QUERY).matches;
  }

  fontsLoaded(): boolean {
    return !this.isBrowser || !document.fonts || document.fonts.status === 'loaded';
  }

  whenFontsLoaded(): Promise<void> {
    if (!this.isBrowser) return Promise.resolve();
    return (document.fonts?.ready ?? Promise.resolve()).then(() => undefined);
  }

  readTurnDurationMs(fallbackMs: number): number {
    if (!this.isBrowser) return fallbackMs;
    const host = document.querySelector('.frontoffice-layout') ?? document.documentElement;
    const raw = getComputedStyle(host).getPropertyValue(TURN_DURATION_PROPERTY);
    const seconds = parseFloat(raw);
    if (Number.isNaN(seconds)) return fallbackMs;
    return raw.trim().endsWith('ms') ? seconds : seconds * 1000;
  }

  devicePixelRatio(): number {
    return this.isBrowser ? window.devicePixelRatio || 1 : 1;
  }

  openInNewTab(url: string): void {
    if (this.isBrowser) window.open(url, '_blank');
  }

  isOnline(): boolean {
    return !this.isBrowser || typeof navigator === 'undefined' || navigator.onLine !== false;
  }

  subscribeOnlineChange(listener: () => void): () => void {
    if (!this.isBrowser) return () => undefined;
    window.addEventListener('online', listener);
    window.addEventListener('offline', listener);
    return () => {
      window.removeEventListener('online', listener);
      window.removeEventListener('offline', listener);
    };
  }

  whenPageIdle(task: () => void): void {
    if (!this.isBrowser) return;
    void afterWindowLoad().then(afterMainThreadIdle).then(task);
  }

  runInBrowser(task: () => void): void {
    if (this.isBrowser) task();
  }

  runOnServer(task: () => void): void {
    if (!this.isBrowser) task();
  }
}
