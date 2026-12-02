import {
  createMockApiRoot,
  createMockFetch,
  loadApiContainerTool,
  removeMockApiRoots
} from '../mocks/api-container.mock';

describe('API container check', () => {
  afterEach(async () => {
    await removeMockApiRoots();
  });

  it('should pass when the API container reports the current code hash', async () => {
    const apiRoot = await createMockApiRoot();
    const { computeApiCodeHash, checkApiContainer } = await loadApiContainerTool();
    const expectedHash = computeApiCodeHash(apiRoot);

    const result = await checkApiContainer({
      apiRoot,
      apiUrl: 'http://127.0.0.1:4510/',
      fetchFn: createMockFetch({ ok: true, status: 200, body: { codeHash: expectedHash } })
    });

    expect(result).toEqual({ ok: true, codeHash: expectedHash });
  });

  it('should fail with a clear message when the API container is unreachable, unhealthy, or running outdated code', async () => {
    const apiRoot = await createMockApiRoot();
    const { checkApiContainer } = await loadApiContainerTool();

    await expect(
      checkApiContainer({
        apiRoot,
        fetchFn: createMockFetch({ ok: false, status: 0, error: new Error('ECONNREFUSED') })
      })
    ).rejects.toThrow(/ibid-website-api is not running.*docker-up/);

    await expect(
      checkApiContainer({
        apiRoot,
        fetchFn: createMockFetch({ ok: false, status: 503 })
      })
    ).rejects.toThrow(/ibid-website-api is not running.*HTTP 503.*docker-up/);

    await expect(
      checkApiContainer({
        apiRoot,
        fetchFn: createMockFetch({ ok: true, status: 200, body: { codeHash: 'stale-hash' } })
      })
    ).rejects.toThrow(/ibid-website-api is running outdated code.*docker-up/);
  });
});
