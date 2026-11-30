import { InjectionToken } from '@angular/core';

export type FetchFunction = (url: string, init: RequestInit) => Promise<Response>;

export const FETCH = new InjectionToken<FetchFunction>('FETCH', {
  providedIn: 'root',
  factory: () => (url, init) => globalThis.fetch(url, init)
});
