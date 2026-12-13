import type { FetchFunction } from './fetch.token';
import { HttpStatusError, NETWORK_FAILURE_STATUS } from './http-request.errors';

function failureOf(url: string, signal: AbortSignal | null | undefined, cause: unknown): unknown {
  return signal?.aborted ? signal.reason : new HttpStatusError(NETWORK_FAILURE_STATUS, url, { cause });
}

async function send(fetchFn: FetchFunction, url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetchFn(url, init);
  } catch (error: unknown) {
    throw failureOf(url, init.signal, error);
  }
}

export async function fetchOk(fetchFn: FetchFunction, url: string, init: RequestInit): Promise<Response> {
  const response = await send(fetchFn, url, init);
  if (!response.ok) {
    throw new HttpStatusError(response.status, url);
  }
  return response;
}
