export const NETWORK_FAILURE_STATUS = 0;

export class HttpStatusError extends Error {
  override readonly name = 'HttpStatusError';

  constructor(
    readonly status: number,
    readonly url: string
  ) {
    super(`Request to ${url} failed with status ${status}`);
  }
}

export class RequestTimeoutError extends Error {
  override readonly name = 'TimeoutError';

  constructor(readonly url: string) {
    super(`Request to ${url} timed out`);
  }
}
