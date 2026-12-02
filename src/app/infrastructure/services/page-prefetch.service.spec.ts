import { TestBed } from '@angular/core/testing';
import { createFetchStub, type FetchStub } from '../../../mocks/fetch-stub.mock';
import { PREFETCH_FIXTURES } from '../../../mocks/page-prefetch.mock';
import { FETCH } from '../http/fetch.token';
import { PagePrefetchService } from './page-prefetch.service';

const { first, second, third, foreign, foreignPath, pictureBody } = PREFETCH_FIXTURES;

describe('PagePrefetchService', () => {
  let stub: FetchStub;
  let prefetch: PagePrefetchService;

  beforeEach(() => {
    stub = createFetchStub();
    TestBed.configureTestingModule({ providers: [{ provide: FETCH, useValue: stub.fetch }] });
    prefetch = TestBed.inject(PagePrefetchService);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('should request each picture once, two at a time and only from this site', async () => {
    prefetch.sync([first, second, third, first, foreign]);
    prefetch.sync([first, second, third]);

    stub.expectNone(foreignPath);
    stub.expectNone(third);
    const firstRequest = stub.expectOne(first);
    stub.expectOne(second);

    firstRequest.flush(pictureBody);
    await vi.waitFor(() => stub.expectOne(third));

    prefetch.sync([first]);
    stub.expectNone(first);
  });

  it('should cancel the requests no longer wanted and ask again for a cancelled picture', () => {
    prefetch.sync([first, second]);
    const firstRequest = stub.expectOne(first);
    const secondRequest = stub.expectOne(second);

    prefetch.sync([second]);
    expect(firstRequest.cancelled).toBe(true);
    expect(secondRequest.cancelled).toBe(false);

    prefetch.cancelAll();
    expect(secondRequest.cancelled).toBe(true);

    prefetch.sync([first]);
    stub.expectOne(first);
  });

  it('should carry on without errors when a request fails', async () => {
    prefetch.sync([first, second, third]);
    stub.expectOne(first).error();
    stub.expectOne(second).flush(pictureBody);

    await vi.waitFor(() => stub.expectOne(third));
  });
});
