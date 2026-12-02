import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { FETCH } from '../http/fetch.token';

const MAX_CONCURRENT_REQUESTS = 2;

@Injectable({ providedIn: 'root' })
export class PagePrefetchService {
  private readonly fetcher = inject(FETCH);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly inflight = new Map<string, AbortController>();
  private readonly done = new Set<string>();
  private queue: readonly string[] = [];

  public sync(urls: readonly string[]): void {
    if (!this.isBrowser) return;
    const wanted = this.sameOriginUrlsOf(urls);
    this.abortUnwanted(wanted);
    this.queue = wanted.filter(url => !this.done.has(url));
    this.startQueued();
  }

  public cancelAll(): void {
    this.queue = [];
    this.inflight.forEach(controller => controller.abort());
    this.inflight.clear();
  }

  private abortUnwanted(wanted: readonly string[]): void {
    Array.from(this.inflight)
      .filter(([url]) => !wanted.includes(url))
      .forEach(([url, controller]) => {
        controller.abort();
        this.inflight.delete(url);
      });
  }

  private sameOriginUrlsOf(urls: readonly string[]): readonly string[] {
    const origin = new URL(document.baseURI).origin;
    const absolute = urls.flatMap(url => this.absoluteUrlOf(url));
    return Array.from(new Set(absolute.filter(url => new URL(url).origin === origin)));
  }

  private absoluteUrlOf(url: string): readonly string[] {
    try {
      return [new URL(url, document.baseURI).href];
    } catch {
      return [];
    }
  }

  private startQueued(): void {
    const free = Math.max(0, MAX_CONCURRENT_REQUESTS - this.inflight.size);
    const waiting = this.queue.filter(url => !this.inflight.has(url) && !this.done.has(url));
    const next = waiting.slice(0, free);
    this.queue = this.queue.filter(url => !next.includes(url));
    next.forEach(url => void this.warm(url));
  }

  private async warm(url: string): Promise<void> {
    const controller = new AbortController();
    this.inflight.set(url, controller);
    try {
      const init: RequestInit & { readonly priority: 'low' } = {
        priority: 'low',
        credentials: 'same-origin',
        signal: controller.signal
      };
      const response = await this.fetcher(url, init);
      await response.blob();
      if (!controller.signal.aborted) this.done.add(url);
    } catch {
      return;
    } finally {
      this.finish(url, controller);
    }
  }

  private finish(url: string, controller: AbortController): void {
    if (this.inflight.get(url) === controller) this.inflight.delete(url);
    this.startQueued();
  }
}
