import { TestBed } from '@angular/core/testing';
import { PREFETCH_FIXTURES } from '../../../mocks/page-prefetch.mock';
import { PagePrefetchService } from '../../infrastructure/services/page-prefetch.service';
import { PageAheadState } from './page-ahead.state';

const { first, second } = PREFETCH_FIXTURES;

async function becomeIdle(callbacks: readonly IdleRequestCallback[]): Promise<void> {
  window.dispatchEvent(new Event('load'));
  await vi.waitFor(() => expect(callbacks.length).toBeGreaterThan(0));
  callbacks.forEach(callback => callback({ didTimeout: false, timeRemaining: () => 50 }));
}

describe('PageAheadState', () => {
  const idleCallbacks: IdleRequestCallback[] = [];
  let sync: ReturnType<typeof vi.fn>;
  let cancelAll: ReturnType<typeof vi.fn>;
  let state: PageAheadState;

  beforeEach(() => {
    idleCallbacks.length = 0;
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
    vi.stubGlobal('requestIdleCallback', (callback: IdleRequestCallback) => idleCallbacks.push(callback));
    sync = vi.fn();
    cancelAll = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: PagePrefetchService, useValue: { sync, cancelAll } }]
    });
    state = TestBed.inject(PageAheadState);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('should start requesting only after the page is idle and keep only the latest pictures', async () => {
    state.request([first]);
    state.request([second]);
    expect(sync).not.toHaveBeenCalled();

    await becomeIdle(idleCallbacks);
    await vi.waitFor(() => expect(sync).toHaveBeenCalledTimes(1));

    expect(sync).toHaveBeenCalledWith([second]);
  });

  it('should drop a request that was cancelled before the page became idle', async () => {
    state.request([first]);
    state.cancel();
    await becomeIdle(idleCallbacks);
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();

    expect(sync).not.toHaveBeenCalled();
    expect(cancelAll).toHaveBeenCalled();
  });
});
