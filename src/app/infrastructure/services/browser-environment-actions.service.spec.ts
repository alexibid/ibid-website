import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrowserEnvironmentService, PAGE_IDLE_TIMEOUT_MS } from './browser-environment.service';

type IdleRequest = (callback: IdleRequestCallback, options?: IdleRequestOptions) => number;

function createService(platform: 'browser' | 'server'): BrowserEnvironmentService {
  TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: platform }] });
  return TestBed.inject(BrowserEnvironmentService);
}

function stubReadyState(state: DocumentReadyState): void {
  vi.spyOn(document, 'readyState', 'get').mockReturnValue(state);
}

function stubOnline(online: boolean): void {
  vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(online);
}

describe('BrowserEnvironmentService running work', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('should run browser work once, at once, and never server work, and propagate its errors', () => {
    const service = createService('browser');
    const browserWork = vi.fn();
    const serverWork = vi.fn();

    service.runInBrowser(browserWork);
    service.runOnServer(serverWork);

    expect(browserWork).toHaveBeenCalledTimes(1);
    expect(serverWork).not.toHaveBeenCalled();
    expect(() => service.runInBrowser(() => { throw new Error('boom'); })).toThrow('boom');
  });

  it('should run server work and never browser work on the server render', () => {
    const service = createService('server');
    const browserWork = vi.fn();
    const serverWork = vi.fn();

    service.runInBrowser(browserWork);
    service.runOnServer(serverWork);

    expect(browserWork).not.toHaveBeenCalled();
    expect(serverWork).toHaveBeenCalledTimes(1);
  });
});

describe('BrowserEnvironmentService device', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    TestBed.resetTestingModule();
  });

  it('should report the pixel ratio, with 1 when the browser reports none, and open a new tab', () => {
    const service = createService('browser');
    const open = vi.spyOn(window, 'open').mockReturnValue(null);

    vi.stubGlobal('devicePixelRatio', 2.5);
    expect(service.devicePixelRatio()).toBe(2.5);
    vi.stubGlobal('devicePixelRatio', 0);
    expect(service.devicePixelRatio()).toBe(1);
    service.openInNewTab('/pt/sobre');

    expect(open).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith('/pt/sobre', '_blank');
  });
});

describe('BrowserEnvironmentService waiting for an idle page', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    TestBed.resetTestingModule();
  });

  it('should wait for the load event and then for an idle callback with a 2000 ms timeout', async () => {
    stubReadyState('loading');
    const queued: IdleRequestCallback[] = [];
    const requestIdle = vi.fn<IdleRequest>((callback) => queued.push(callback));
    vi.stubGlobal('requestIdleCallback', requestIdle);
    const task = vi.fn();

    createService('browser').whenPageIdle(task);
    await Promise.resolve();
    expect(requestIdle).not.toHaveBeenCalled();

    window.dispatchEvent(new Event('load'));
    await vi.waitFor(() => expect(requestIdle).toHaveBeenCalledWith(expect.any(Function), { timeout: PAGE_IDLE_TIMEOUT_MS }));
    expect(task).not.toHaveBeenCalled();

    queued.forEach((callback) => callback({ didTimeout: false, timeRemaining: () => 50 }));
    await vi.waitFor(() => expect(task).toHaveBeenCalledTimes(1));
    expect(PAGE_IDLE_TIMEOUT_MS).toBe(2000);
  });

  it('should skip the load wait when the page has loaded and fall back to one macrotask without idle callbacks', async () => {
    vi.useFakeTimers();
    stubReadyState('complete');
    vi.stubGlobal('requestIdleCallback', undefined);
    const task = vi.fn();

    createService('browser').whenPageIdle(task);
    await Promise.resolve();
    expect(task).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(0);

    expect(task).toHaveBeenCalledTimes(1);
  });

  it('should never run the work or register anything on the server render', async () => {
    const requestIdle = vi.fn<IdleRequest>();
    vi.stubGlobal('requestIdleCallback', requestIdle);
    const addListener = vi.spyOn(window, 'addEventListener');
    const task = vi.fn();

    createService('server').whenPageIdle(task);
    await Promise.resolve();
    await Promise.resolve();

    expect(task).not.toHaveBeenCalled();
    expect(requestIdle).not.toHaveBeenCalled();
    expect(addListener).not.toHaveBeenCalled();
  });
});

describe('BrowserEnvironmentService connection', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('should follow navigator.onLine and tell the listener about online and offline events until it unsubscribes', () => {
    const service = createService('browser');
    const listener = vi.fn();

    stubOnline(false);
    expect(service.isOnline()).toBe(false);
    stubOnline(true);
    expect(service.isOnline()).toBe(true);

    const unsubscribe = service.subscribeOnlineChange(listener);
    window.dispatchEvent(new Event('offline'));
    window.dispatchEvent(new Event('online'));
    unsubscribe();
    window.dispatchEvent(new Event('offline'));
    window.dispatchEvent(new Event('online'));

    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('should be online on the server render and never call the listener', () => {
    const service = createService('server');
    const listener = vi.fn();

    service.subscribeOnlineChange(listener);
    window.dispatchEvent(new Event('offline'));

    expect(service.isOnline()).toBe(true);
    expect(listener).not.toHaveBeenCalled();
  });
});
