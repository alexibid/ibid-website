import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrowserEnvironmentService } from './browser-environment.service';

type FontFaceSetStub = { readonly status: string; readonly ready: Promise<unknown> };

function createService(platform: 'browser' | 'server'): BrowserEnvironmentService {
  TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: platform }] });
  return TestBed.inject(BrowserEnvironmentService);
}

function stubWidth(width: number): void {
  Object.defineProperty(window, 'innerWidth', { value: width, configurable: true, writable: true });
}

function stubFonts(fonts: FontFaceSetStub | undefined): void {
  Object.defineProperty(document, 'fonts', { value: fonts, configurable: true });
}

describe('BrowserEnvironmentService in the browser', () => {
  const originalWidth = window.innerWidth;

  afterEach(() => {
    stubWidth(originalWidth);
    Reflect.deleteProperty(document, 'fonts');
    document.documentElement.style.removeProperty('--cover-turn-duration');
    vi.unstubAllGlobals();
    TestBed.resetTestingModule();
  });

  it('should be desktop from 768 pixels wide and not below it, and report the width', () => {
    const service = createService('browser');

    stubWidth(767);
    expect([service.viewportWidth(), service.isDesktop()]).toEqual([767, false]);
    stubWidth(768);
    expect([service.viewportWidth(), service.isDesktop()]).toEqual([768, true]);
  });

  it('should tell the listener about each resize until it unsubscribes', () => {
    const service = createService('browser');
    const listener = vi.fn();

    const unsubscribe = service.subscribeViewportResize(listener);
    window.dispatchEvent(new Event('resize'));
    unsubscribe();
    window.dispatchEvent(new Event('resize'));

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('should follow the reduced motion preference of the visitor', () => {
    const service = createService('browser');
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce'), media: query }));

    expect(service.prefersReducedMotion()).toBe(true);
  });

  it('should count missing font support as loaded and otherwise follow the font status', async () => {
    const service = createService('browser');

    stubFonts(undefined);
    expect(service.fontsLoaded()).toBe(true);
    await expect(service.whenFontsLoaded()).resolves.toBeUndefined();

    stubFonts({ status: 'loading', ready: Promise.resolve() });
    expect(service.fontsLoaded()).toBe(false);
    stubFonts({ status: 'loaded', ready: Promise.resolve() });
    expect(service.fontsLoaded()).toBe(true);
  });

  it('should read the turn duration in seconds or milliseconds and fall back when it is not set', () => {
    const service = createService('browser');
    const style = document.documentElement.style;

    expect(service.readTurnDurationMs(800)).toBe(800);
    style.setProperty('--cover-turn-duration', '0.5s');
    expect(service.readTurnDurationMs(800)).toBe(500);
    style.setProperty('--cover-turn-duration', '300ms');
    expect(service.readTurnDurationMs(800)).toBe(300);
  });
});

describe('BrowserEnvironmentService on the server render', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('should answer with the values of a desktop that is online and has everything loaded', async () => {
    const service = createService('server');

    expect(service.viewportWidth()).toBe(Number.POSITIVE_INFINITY);
    expect(service.isDesktop()).toBe(true);
    expect(service.prefersReducedMotion()).toBe(false);
    expect(service.fontsLoaded()).toBe(true);
    await expect(service.whenFontsLoaded()).resolves.toBeUndefined();
    expect(service.readTurnDurationMs(800)).toBe(800);
    expect(service.devicePixelRatio()).toBe(1);
    expect(service.isOnline()).toBe(true);
  });

  it('should never touch the window: no listeners and no new tab', () => {
    const service = createService('server');
    const addListener = vi.spyOn(window, 'addEventListener');
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const listener = vi.fn();

    service.subscribeViewportResize(listener)();
    service.subscribeOnlineChange(listener)();
    service.openInNewTab('/pt');

    expect(addListener).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
  });
});
