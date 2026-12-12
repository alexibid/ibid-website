import { TestBed } from '@angular/core/testing';
import { PREFETCH_FIXTURES } from '../../../mocks/page-prefetch.mock';
import { createBrowserEnvironmentFake, provideBrowserFakes } from '../../../mocks/browser-fakes.mock';
import { PagePrefetchService } from '../../infrastructure/services/page-prefetch.service';
import { PageAheadState } from './page-ahead.state';

const { first, second } = PREFETCH_FIXTURES;

describe('PageAheadState', () => {
  let environment: ReturnType<typeof createBrowserEnvironmentFake>;
  let sync: ReturnType<typeof vi.fn>;
  let cancelAll: ReturnType<typeof vi.fn>;
  let state: PageAheadState;

  beforeEach(() => {
    environment = createBrowserEnvironmentFake({ idle: 'manual' });
    sync = vi.fn();
    cancelAll = vi.fn();
    TestBed.configureTestingModule({
      providers: [...provideBrowserFakes(environment), { provide: PagePrefetchService, useValue: { sync, cancelAll } }]
    });
    state = TestBed.inject(PageAheadState);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('should start requesting only after the page is idle and keep only the latest pictures', async () => {
    state.request([first]);
    state.request([second]);
    expect(sync).not.toHaveBeenCalled();

    environment.becomeIdle();
    await vi.waitFor(() => expect(sync).toHaveBeenCalledTimes(1));

    expect(sync).toHaveBeenCalledWith([second]);
    expect(environment.whenPageIdle).toHaveBeenCalledTimes(1);
  });

  it('should drop a request that was cancelled before the page became idle', async () => {
    state.request([first]);
    state.cancel();
    environment.becomeIdle();
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();

    expect(sync).not.toHaveBeenCalled();
    expect(cancelAll).toHaveBeenCalled();
  });
});
