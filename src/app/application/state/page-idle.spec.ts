import { createBrowserEnvironmentFake } from '../../../mocks/browser-fakes.mock';
import { afterPageLoadIdle } from './page-idle';

function trackSettled(promise: Promise<void>): () => boolean {
  let settled = false;
  void promise.then(() => (settled = true));
  return () => settled;
}

describe('afterPageLoadIdle', () => {
  it('should stay pending until the browser reports the page idle and then resolve once', async () => {
    const environment = createBrowserEnvironmentFake({ idle: 'manual' });

    const idle = afterPageLoadIdle(environment);
    const isSettled = trackSettled(idle);
    await Promise.resolve();
    expect(isSettled()).toBe(false);
    expect(environment.whenPageIdle).toHaveBeenCalledTimes(1);

    environment.becomeIdle();

    await expect(idle).resolves.toBeUndefined();
  });

  it('should never resolve on a page that never becomes idle, such as the server render', async () => {
    const environment = createBrowserEnvironmentFake({ idle: 'manual', platform: 'server' });

    const isSettled = trackSettled(afterPageLoadIdle(environment));
    await Promise.resolve();
    await Promise.resolve();

    expect(isSettled()).toBe(false);
  });
});
