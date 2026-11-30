import type { FetchFunction } from '../app/infrastructure/http/fetch.token';

const STUB_ORIGIN = 'http://fetch-stub.test';

export interface StubbedRequestInit {
  readonly url: string;
  readonly method: string;
  readonly body: unknown;
  readonly priority: RequestPriority | undefined;
  readonly headers: HeadersInit | undefined;
}

export interface StubbedStatus {
  readonly status: number;
  readonly statusText: string;
}

export interface StubbedRequest {
  readonly request: StubbedRequestInit;
  readonly cancelled: boolean;
  flush(body: unknown, status?: StubbedStatus): void;
  error(event?: ProgressEvent): void;
}

export interface FetchStub {
  readonly fetch: FetchFunction;
  expectOne(path: string): StubbedRequest;
  expectNone(path: string): void;
  verify(): void;
}

interface PendingRequest extends StubbedRequest {
  readonly path: string;
}

interface Settlement {
  readonly resolve: (response: Response) => void;
  readonly reject: (reason: unknown) => void;
}

function pathOf(url: string): string {
  return new URL(url, STUB_ORIGIN).pathname;
}

function parseBody(body: BodyInit | null | undefined): unknown {
  return typeof body === 'string' ? JSON.parse(body) : body;
}

function responseOf(body: unknown, status: StubbedStatus | undefined): Response {
  const payload = body === null || typeof body === 'string' ? body : JSON.stringify(body);
  return new Response(payload, status ?? { status: 200, statusText: 'OK' });
}

function createPendingRequest(url: string, init: RequestInit, settle: Settlement): PendingRequest {
  const signal = init.signal ?? undefined;
  signal?.addEventListener('abort', () => settle.reject(signal.reason), { once: true });
  return {
    path: pathOf(url),
    request: {
      url,
      method: init.method ?? 'GET',
      body: parseBody(init.body),
      priority: init.priority,
      headers: init.headers
    },
    get cancelled(): boolean {
      return signal?.aborted ?? false;
    },
    flush: (body, status) => settle.resolve(responseOf(body, status)),
    error: (event = new ProgressEvent('error')) => settle.reject(new TypeError(`Failed to fetch: ${event.type}`))
  };
}

export function createFetchStub(): FetchStub {
  const open: PendingRequest[] = [];
  const matching = (path: string): PendingRequest[] => open.filter((request) => request.path === pathOf(path));

  return {
    fetch: (url, init) =>
      new Promise<Response>((resolve, reject) => {
        open.push(createPendingRequest(url, init, { resolve, reject }));
      }),
    expectOne: (path) => {
      const found = matching(path);
      if (found.length !== 1) {
        throw new Error(`Expected one request to ${path}, found ${found.length}`);
      }
      open.splice(open.indexOf(found[0]), 1);
      return found[0];
    },
    expectNone: (path) => {
      const found = matching(path);
      if (found.length > 0) {
        throw new Error(`Expected no request to ${path}, found ${found.length}`);
      }
    },
    verify: () => {
      const unhandled = open.filter((request) => !request.cancelled);
      if (unhandled.length > 0) {
        throw new Error(`Unhandled requests: ${unhandled.map((request) => request.path).join(', ')}`);
      }
    }
  };
}
