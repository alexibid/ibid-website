import type { BrowserEnvironmentPort } from '../../domain/ports/browser-environment.port';

export function afterPageLoadIdle(environment: BrowserEnvironmentPort): Promise<void> {
  return new Promise((resolve) => environment.whenPageIdle(resolve));
}
