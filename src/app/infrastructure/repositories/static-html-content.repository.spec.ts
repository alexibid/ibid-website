import { PLATFORM_ID, TransferState } from '@angular/core';
import { PlatformLocation } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { PageType } from '../../domain/models/page-type.enum';
import { STATIC_HTML_FIXTURES } from '../../../mocks/static-html.mock';
import { type FetchStub, createFetchStub } from '../../../mocks/fetch-stub.mock';
import { FETCH } from '../http/fetch.token';
import { HttpStatusError } from '../http/http-request.errors';
import { UiErrorService } from '../services/ui-error.service';
import { StaticHtmlContentRepository } from './static-html-content.repository';

describe('StaticHtmlContentRepository', () => {
  let repo: StaticHtmlContentRepository;
  let httpMock: FetchStub;
  let transferState: TransferState;

  function setupRepository(platformId: 'browser' | 'server' = 'browser'): void {
    TestBed.resetTestingModule();
    httpMock = createFetchStub();
    TestBed.configureTestingModule({
      providers: [
        { provide: PLATFORM_ID, useValue: platformId },
        { provide: FETCH, useValue: httpMock.fetch },
        StaticHtmlContentRepository
      ]
    });
    repo = TestBed.inject(StaticHtmlContentRepository);
    transferState = TestBed.inject(TransferState);
  }

  function expectRequest(path: string): ReturnType<FetchStub['expectOne']> {
    return httpMock.expectOne(path);
  }

  async function nextRequest(path: string): Promise<ReturnType<FetchStub['expectOne']>> {
    return vi.waitFor(() => expectRequest(path));
  }

  beforeEach(() => {
    setupRepository('browser');
  });

  afterEach(() => {
    httpMock.verify();
    TestBed.resetTestingModule();
  });

  it('should fetch /pages/routes.json through the platform fetch on TransferState miss and map urls', async () => {
    const urlsPromise = repo.getUrls();
    const req = expectRequest(STATIC_HTML_FIXTURES.routesJsonUrl);
    expect(req.request.method).toBe('GET');
    req.flush(STATIC_HTML_FIXTURES.manifest);

    const urls = await urlsPromise;
    expect(urls).toHaveLength(STATIC_HTML_FIXTURES.manifest.urls.length);
    expect(urls[1].page_id).toBe(STATIC_HTML_FIXTURES.chapterPage.id);
    expect(urls[1].expand?.page_id?.title).toBe(STATIC_HTML_FIXTURES.chapterPage.title);
    expect(urls[1].expand?.page_id?.content).toBe('');

    setupRepository('browser');
    const emptyPromise = repo.getUrls();
    expectRequest(STATIC_HTML_FIXTURES.routesJsonUrl).flush(STATIC_HTML_FIXTURES.emptyManifest);
    expect(await emptyPromise).toEqual([]);
  });

  it('should fetch /pages/<lang>/<pageId>.html as text on TransferState miss and return CmsPage', async () => {
    const pagePromise = repo.getPage(STATIC_HTML_FIXTURES.chapterPage.id);
    const routesReq = expectRequest(STATIC_HTML_FIXTURES.routesJsonUrl);
    expect(routesReq.request.method).toBe('GET');
    routesReq.flush(STATIC_HTML_FIXTURES.manifest);

    const htmlReq = await nextRequest(STATIC_HTML_FIXTURES.chapterHtmlUrl);
    expect(htmlReq.request.method).toBe('GET');
    expect(htmlReq.request.priority).toBe('auto');
    htmlReq.flush(STATIC_HTML_FIXTURES.chapterPage.content);

    const page = await pagePromise;
    expect(page.id).toBe(STATIC_HTML_FIXTURES.chapterPage.id);
    expect(page.title).toBe(STATIC_HTML_FIXTURES.chapterPage.title);
    expect(page.type).toBe(STATIC_HTML_FIXTURES.chapterPage.type);
    expect(page.lang).toBe(STATIC_HTML_FIXTURES.chapterPage.lang);
    expect(page.content).toBe(STATIC_HTML_FIXTURES.chapterPage.content);
  });

  it('should fetch page HTML at the requested low priority for background loads', async () => {
    const pagePromise = repo.getPage(STATIC_HTML_FIXTURES.chapterPage.id, { priority: 'low' });
    expectRequest(STATIC_HTML_FIXTURES.routesJsonUrl).flush(STATIC_HTML_FIXTURES.manifest);

    const htmlReq = await nextRequest(STATIC_HTML_FIXTURES.chapterHtmlUrl);
    expect(htmlReq.request.priority).toBe('low');
    htmlReq.flush(STATIC_HTML_FIXTURES.chapterPage.content);

    expect((await pagePromise).content).toBe(STATIC_HTML_FIXTURES.chapterPage.content);
  });

  it('should write routes and page HTML to TransferState on server miss and reuse on browser hit without HTTP requests', async () => {
    setupRepository('server');
    const setSpy = vi.spyOn(transferState, 'set');

    const serverPagePromise = repo.getPage(STATIC_HTML_FIXTURES.chapterPage.id);
    expectRequest(STATIC_HTML_FIXTURES.routesJsonUrl).flush(STATIC_HTML_FIXTURES.manifest);
    (await nextRequest(STATIC_HTML_FIXTURES.chapterHtmlUrl)).flush(STATIC_HTML_FIXTURES.chapterPage.content);
    await serverPagePromise;

    expect(setSpy).toHaveBeenCalled();
    const capturedEntries = setSpy.mock.calls.map(([key, value]) => ({ key, value }));
    httpMock.verify();

    setupRepository('browser');
    for (const entry of capturedEntries) {
      transferState.set(entry.key, entry.value);
    }

    const cachedPage = await repo.getPage(STATIC_HTML_FIXTURES.chapterPage.id);
    httpMock.expectNone(STATIC_HTML_FIXTURES.routesJsonUrl);
    httpMock.expectNone(STATIC_HTML_FIXTURES.chapterHtmlUrl);
    expect(cachedPage.id).toBe(STATIC_HTML_FIXTURES.chapterPage.id);
    expect(cachedPage.content).toBe(STATIC_HTML_FIXTURES.chapterPage.content);
  });

  it('should load sections for type and language from routes.json and /pages/<lang>/<pageId>.html', async () => {
    const sectionsPromise = repo.loadSections(PageType.Home, 'pt');
    expectRequest(STATIC_HTML_FIXTURES.routesJsonUrl).flush(STATIC_HTML_FIXTURES.manifest);

    const coverReq = await nextRequest(STATIC_HTML_FIXTURES.homeCoverHtmlUrl);
    expect(coverReq.request.method).toBe('GET');
    coverReq.flush(STATIC_HTML_FIXTURES.homeSections[0].content);

    const indexReq = await nextRequest(STATIC_HTML_FIXTURES.homeIndexHtmlUrl);
    expect(indexReq.request.method).toBe('GET');
    indexReq.flush(STATIC_HTML_FIXTURES.homeSections[1].content);

    const sections = await sectionsPromise;
    expect(sections).toHaveLength(STATIC_HTML_FIXTURES.homeSections.length);
    expect(sections[0].content).toBe(STATIC_HTML_FIXTURES.homeSections[0].content);
    expect(sections[1].content).toBe(STATIC_HTML_FIXTURES.homeSections[1].content);

    const ptChapters = await repo.getPages({ type: PageType.Chapter, lang: 'pt' });
    expect(ptChapters).toHaveLength(1);
    expect(ptChapters[0].id).toBe(STATIC_HTML_FIXTURES.chapterPage.id);

    const unknownSections = await repo.loadSections(PageType.Home, 'xx');
    expect(unknownSections).toEqual([]);
  });

  it('should reject path traversal or invalid segment characters matching /^[a-zA-Z0-9._-]+$/', async () => {
    for (const invalidId of STATIC_HTML_FIXTURES.invalidPathIds) {
      await expect(repo.getPage(invalidId)).rejects.toThrow();
    }

    setupRepository('browser');
    const badLangPromise = repo.getPage(STATIC_HTML_FIXTURES.traversalPageId);
    expectRequest(STATIC_HTML_FIXTURES.routesJsonUrl).flush(STATIC_HTML_FIXTURES.traversalManifest);
    await expect(badLangPromise).rejects.toThrow();
  });

  it('should throw an error when requested pageId is missing from routes.json', async () => {
    const missingPromise = repo.getPage(STATIC_HTML_FIXTURES.missingPageId);
    expectRequest(STATIC_HTML_FIXTURES.routesJsonUrl).flush(STATIC_HTML_FIXTURES.manifest);
    await expect(missingPromise).rejects.toThrow();
  });

  it('should propagate HTTP errors when routes.json or page HTML request fails', async () => {
    const routesFail = repo.getUrls();
    expectRequest(STATIC_HTML_FIXTURES.routesJsonUrl).flush(null, STATIC_HTML_FIXTURES.httpError500);
    await expect(routesFail).rejects.toBeDefined();

    setupRepository('browser');
    const htmlFail = repo.getPage(STATIC_HTML_FIXTURES.chapterPage.id);
    expectRequest(STATIC_HTML_FIXTURES.routesJsonUrl).flush(STATIC_HTML_FIXTURES.manifest);
    (await nextRequest(STATIC_HTML_FIXTURES.chapterHtmlUrl)).flush(null, STATIC_HTML_FIXTURES.httpError404);
    await expect(htmlFail).rejects.toBeDefined();
  });

  it('should show the matching page error when a static content request fails or the network is down', async () => {
    const uiError = TestBed.inject(UiErrorService);
    const routesFail = repo.getUrls();
    expectRequest(STATIC_HTML_FIXTURES.routesJsonUrl).flush(null, STATIC_HTML_FIXTURES.httpError404);
    await expect(routesFail).rejects.toBeInstanceOf(HttpStatusError);
    expect(uiError.currentError()).toBe('not-found');

    const offline = repo.getUrls();
    expectRequest(STATIC_HTML_FIXTURES.routesJsonUrl).error();
    await expect(offline).rejects.toMatchObject({ status: 0 });
    expect(uiError.currentError()).toBe('error-network');
  });

  it('should resolve static content requests against the rendered page origin on the server', async () => {
    setupRepository('server');
    const href = TestBed.inject(PlatformLocation).href;
    const urlsPromise = repo.getUrls();
    const req = expectRequest(STATIC_HTML_FIXTURES.routesJsonUrl);
    expect(req.request.url).toBe(new URL(STATIC_HTML_FIXTURES.routesJsonUrl, href).href);
    req.flush(STATIC_HTML_FIXTURES.manifest);

    expect(await urlsPromise).toHaveLength(STATIC_HTML_FIXTURES.manifest.urls.length);
  });
});
