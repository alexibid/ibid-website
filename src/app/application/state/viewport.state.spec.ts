import { TestBed } from '@angular/core/testing';
import {
  FAKE_DESKTOP_WIDTH,
  FAKE_MOBILE_WIDTH,
  createBrowserEnvironmentFake,
  provideBrowserFakes,
  provideServerPlatform
} from '../../../mocks/browser-fakes.mock';
import { ViewportState } from './viewport.state';

describe('ViewportState', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('should start from the width the browser reports, on a phone and on a desktop', () => {
    const phone = createBrowserEnvironmentFake({ viewportWidth: FAKE_MOBILE_WIDTH });
    TestBed.configureTestingModule({ providers: provideBrowserFakes(phone) });
    expect(TestBed.inject(ViewportState).isDesktop()).toBe(false);
    TestBed.resetTestingModule();

    const desktop = createBrowserEnvironmentFake({ viewportWidth: FAKE_DESKTOP_WIDTH });
    TestBed.configureTestingModule({ providers: provideBrowserFakes(desktop) });
    expect(TestBed.inject(ViewportState).isDesktop()).toBe(true);
  });

  it('should follow resizes across the breakpoint and stop listening when destroyed', () => {
    const environment = createBrowserEnvironmentFake({ viewportWidth: FAKE_MOBILE_WIDTH });
    TestBed.configureTestingModule({ providers: provideBrowserFakes(environment) });
    const viewport = TestBed.inject(ViewportState);

    environment.resizeTo(FAKE_DESKTOP_WIDTH);
    expect(viewport.isDesktop()).toBe(true);
    environment.resizeTo(FAKE_MOBILE_WIDTH);
    expect(viewport.isDesktop()).toBe(false);
    expect(environment.resizeListenerCount()).toBe(1);

    TestBed.resetTestingModule();
    expect(environment.unsubscribeResize).toHaveBeenCalledTimes(1);
  });

  it('should be desktop on the server render', () => {
    TestBed.configureTestingModule({ providers: [provideServerPlatform()] });

    expect(TestBed.inject(ViewportState).isDesktop()).toBe(true);
  });
});
