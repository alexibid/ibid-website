import { createBrowserEnvironmentFake } from '../../../mocks/browser-fakes.mock';
import { viewportResizes } from './viewport-resizes';

describe('viewportResizes', () => {
  it('should emit on every resize and stop listening once unsubscribed', () => {
    const environment = createBrowserEnvironmentFake();
    const emissions: number[] = [];

    const subscription = viewportResizes(environment).subscribe(() => emissions.push(environment.viewportWidth()));
    environment.resizeTo(500);
    environment.resizeTo(900);
    subscription.unsubscribe();
    environment.resizeTo(300);

    expect(emissions).toEqual([500, 900]);
    expect(environment.unsubscribeResize).toHaveBeenCalledTimes(1);
    expect(environment.resizeListenerCount()).toBe(0);
  });
});
