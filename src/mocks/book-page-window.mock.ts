import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { vi } from 'vitest';
import { SiteFacade } from '../app/application/facades/site.facade';
import { PageAheadState } from '../app/application/state/page-ahead.state';
import { PageWindowState } from '../app/application/state/page-window.state';
import { ViewportState } from '../app/application/state/viewport.state';
import { BookNavigationDirective } from '../app/ui/directives/book-navigation.directive';
import { BookPageWindowDirective } from '../app/ui/directives/book-page-window.directive';
import { park } from '../app/ui/directives/book-page-parking';
import {
  FAKE_MOBILE_WIDTH,
  createBrowserEnvironmentFake,
  provideBrowserFakes,
  type BrowserEnvironmentFakeOptions
} from './browser-fakes.mock';
import { PARKING_FIXTURES } from './book-page-parking.mock';
import { provideEmptyContentRepository } from './content-repository.mock';

export const PAGE_WINDOW_FIXTURES = {
  hostWidthPx: FAKE_MOBILE_WIDTH,
  pictureHeightPx: 100,
  resizeDebounceMs: 150,
  doubleDensityUrl: '/one-800.webp',
  singleDensityUrl: '/one-400.webp'
} as const;

function createHostWithParkedPicture(): HTMLElement {
  const host = document.createElement('div');
  host.style.width = `${PAGE_WINDOW_FIXTURES.hostWidthPx}px`;
  const body = document.createElement('div');
  body.className = 'page-body';
  body.innerHTML = PARKING_FIXTURES.pictureBlockHtml;
  host.append(body);
  document.body.append(host);
  const picture = body.querySelector('img');
  if (picture === null) throw new Error('Picture not found');
  picture.style.display = 'block';
  picture.style.height = `${PAGE_WINDOW_FIXTURES.pictureHeightPx}px`;
  park(picture, PAGE_WINDOW_FIXTURES.pictureHeightPx);
  return host;
}

export function startPageWindow(options: BrowserEnvironmentFakeOptions) {
  const environment = createBrowserEnvironmentFake({ viewportWidth: FAKE_MOBILE_WIDTH, ...options });
  const pageAhead = { request: vi.fn(), cancel: vi.fn() };
  const host = createHostWithParkedPicture();
  const listeners = new Set<() => void>();
  const measured = {
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return { unsubscribe: () => listeners.delete(listener) };
    },
    emit: () => [...listeners].forEach((listener) => listener())
  };
  const navigation = { pageMeasured: measured, hostEl: host, updateCurrentPage: vi.fn() };
  TestBed.configureTestingModule({
    providers: [
      provideEmptyContentRepository(),
      ...provideBrowserFakes(environment),
      { provide: PageAheadState, useValue: pageAhead },
      { provide: BookNavigationDirective, useValue: navigation },
      { provide: Router, useValue: {} },
      { provide: ViewportState, useValue: { isDesktop: signal(false) } },
      { provide: SiteFacade, useValue: { textResized: new Subject<void>() } },
      {
        provide: PageWindowState,
        useValue: {
          pages: signal([1]), ahead: signal([1]), contains: () => false, containsAhead: () => true
        }
      }
    ]
  });
  TestBed.runInInjectionContext(() => new BookPageWindowDirective());
  return { environment, pageAhead, measured, host, measuredListeners: () => listeners.size };
}
