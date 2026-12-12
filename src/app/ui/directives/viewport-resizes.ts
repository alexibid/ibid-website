import { Observable } from 'rxjs';
import type { BrowserEnvironmentPort } from '../../domain/ports/browser-environment.port';

export function viewportResizes(environment: BrowserEnvironmentPort): Observable<void> {
  return new Observable<void>((subscriber) => environment.subscribeViewportResize(() => subscriber.next()));
}
