import { PLATFORM_ID, type Provider } from '@angular/core';
import { vi, type Mock } from 'vitest';
import { BOOK_MEASURER, BROWSER_ENVIRONMENT } from '../app/application/tokens/browser.tokens';
import type { FeatureSides, LayoutMetrics } from '../app/domain/models/book-layout.model';
import type { BookMeasurerPort } from '../app/domain/ports/book-measurer.port';
import type { BrowserEnvironmentPort } from '../app/domain/ports/browser-environment.port';

export const FAKE_DESKTOP_WIDTH = 1200;
export const FAKE_MOBILE_WIDTH = 375;
const DESKTOP_BREAKPOINT = 768;

export const TURN_TIMING_ROWS = [
  { label: 'a phone', width: FAKE_MOBILE_WIDTH, turnMs: 580 },
  { label: 'a desktop', width: FAKE_DESKTOP_WIDTH, turnMs: 900 },
  { label: 'the server render', width: Number.POSITIVE_INFINITY, turnMs: 900 }
] as const;

export interface BrowserEnvironmentFakeOptions {
  readonly viewportWidth?: number;
  readonly platform?: 'browser' | 'server';
  readonly online?: boolean;
  readonly fontsLoaded?: boolean;
  readonly prefersReducedMotion?: boolean;
  readonly turnDurationMs?: number;
  readonly devicePixelRatio?: number;
  readonly idle?: 'immediate' | 'manual';
}

type Fake<Port> = { [Member in keyof Port]: Port[Member] extends (...args: infer Args) => infer Result ? Mock<(...args: Args) => Result> : Port[Member] };

export interface BrowserEnvironmentFake extends Fake<BrowserEnvironmentPort> {
  resizeTo(width: number): void;
  setOnline(online: boolean): void;
  finishFonts(): void;
  becomeIdle(): void;
  readonly resizeListenerCount: () => number;
  readonly unsubscribeResize: Mock<() => void>;
  readonly unsubscribeOnline: Mock<() => void>;
}

export function createBrowserEnvironmentFake(options: BrowserEnvironmentFakeOptions = {}): BrowserEnvironmentFake {
  const state = {
    width: options.viewportWidth ?? FAKE_DESKTOP_WIDTH,
    online: options.online ?? true,
    fontsLoaded: options.fontsLoaded ?? true
  };
  const resizeListeners = new Set<() => void>();
  const onlineListeners = new Set<() => void>();
  const idleTasks: Array<() => void> = [];
  let finishFontsPromise: () => void = () => undefined;
  const fontsPromise = new Promise<void>((resolve) => { finishFontsPromise = resolve; });
  if (state.fontsLoaded) finishFontsPromise();
  const isServer = options.platform === 'server';
  const unsubscribeResize = vi.fn();
  const unsubscribeOnline = vi.fn();

  return {
    viewportWidth: vi.fn(() => state.width),
    isDesktop: vi.fn(() => state.width >= DESKTOP_BREAKPOINT),
    subscribeViewportResize: vi.fn((listener: () => void) => {
      resizeListeners.add(listener);
      return () => { resizeListeners.delete(listener); unsubscribeResize(); };
    }),
    prefersReducedMotion: vi.fn(() => options.prefersReducedMotion ?? false),
    fontsLoaded: vi.fn(() => state.fontsLoaded),
    whenFontsLoaded: vi.fn(() => fontsPromise),
    readTurnDurationMs: vi.fn((fallbackMs: number) => options.turnDurationMs ?? fallbackMs),
    devicePixelRatio: vi.fn(() => options.devicePixelRatio ?? 1),
    openInNewTab: vi.fn(),
    isOnline: vi.fn(() => state.online),
    subscribeOnlineChange: vi.fn((listener: () => void) => {
      onlineListeners.add(listener);
      return () => { onlineListeners.delete(listener); unsubscribeOnline(); };
    }),
    whenPageIdle: vi.fn((task: () => void) => {
      if (options.idle === 'manual') idleTasks.push(task);
      else task();
    }),
    runInBrowser: vi.fn((task: () => void) => { if (!isServer) task(); }),
    runOnServer: vi.fn((task: () => void) => { if (isServer) task(); }),
    resizeTo: (width: number) => { state.width = width; [...resizeListeners].forEach((listener) => listener()); },
    setOnline: (online: boolean) => { state.online = online; [...onlineListeners].forEach((listener) => listener()); },
    finishFonts: () => { state.fontsLoaded = true; finishFontsPromise(); },
    becomeIdle: () => idleTasks.splice(0).forEach((task) => task()),
    resizeListenerCount: () => resizeListeners.size,
    unsubscribeResize,
    unsubscribeOnline
  };
}

export const FAKE_LAYOUT_METRICS: LayoutMetrics = {
  columnWidth: 300, columnHeight: 600, viewportHeight: 700, rootFontSize: 16, lineHeight: 1.5,
  headingGap: 8, isDesktop: true,
  bodyFont: { size: 16, weight: 400, family: 'serif', serif: 'serif' },
  titleFontSpec: { size: 36, weight: 400, family: 'serif', serif: 'serif' },
  titleFont: 'serif', serifFont: 'serif'
};

export const FAKE_FEATURE_SIDES: FeatureSides = { left: false, right: false };

export function createBookMeasurerFake(): { [Member in keyof BookMeasurerPort]: Mock<BookMeasurerPort[Member]> } {
  return {
    buildPaginationViewportKey: vi.fn(
      (host: HTMLElement, context: { readonly isDesktop: boolean; readonly signature: string }) =>
        `fake:${host.clientWidth}x${host.clientHeight}:${context.isDesktop}:${context.signature}`
    ),
    readLayoutMetrics: vi.fn(() => FAKE_LAYOUT_METRICS),
    readFeatureSides: vi.fn(() => FAKE_FEATURE_SIDES),
    measureTextLines: vi.fn(() => 1)
  };
}

export function provideBrowserFakes(
  environment: BrowserEnvironmentPort,
  measurer: BookMeasurerPort = createBookMeasurerFake()
): Provider[] {
  return [
    { provide: BROWSER_ENVIRONMENT, useValue: environment },
    { provide: BOOK_MEASURER, useValue: measurer }
  ];
}

export function provideServerPlatform(): Provider {
  return { provide: PLATFORM_ID, useValue: 'server' };
}

export const MEASURER_FIXTURES = {
  hostSize: { width: 320, height: 640 },
  signature: 'chapter:1',
  textScale: '1.5',
  font: { size: 16, weight: 400, family: 'monospace', serif: 'monospace' },
  plainText: 'alpha beta gamma',
  hyphenatedText: 'alphabetagamma-deltaepsilon',
  wideWidthPx: 10000,
  narrowWidthPx: 1
} as const;
