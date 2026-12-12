import { TestBed } from '@angular/core/testing';
import { PAGE_WINDOW_FIXTURES, startPageWindow } from '../../../mocks/book-page-window.mock';

const { doubleDensityUrl, singleDensityUrl, resizeDebounceMs } = PAGE_WINDOW_FIXTURES;

describe('BookPageWindowDirective', () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.useRealTimers();
    TestBed.resetTestingModule();
  });

  it('should ask for the pictures ahead at the width and pixel density the browser reports', async () => {
    const dense = startPageWindow({ devicePixelRatio: 2 });
    dense.measured.emit();
    await vi.waitFor(() => expect(dense.pageAhead.request).toHaveBeenCalledWith([doubleDensityUrl]));
    TestBed.resetTestingModule();
    document.body.replaceChildren();

    const plain = startPageWindow({ devicePixelRatio: 1 });
    plain.measured.emit();

    await vi.waitFor(() => expect(plain.pageAhead.request).toHaveBeenCalledWith([singleDensityUrl]));
  });

  it('should measure the page again once, 150 ms after the last resize', () => {
    vi.useFakeTimers();
    const { environment, pageAhead } = startPageWindow({});
    TestBed.flushEffects();
    pageAhead.cancel.mockClear();

    environment.resizeTo(500);
    vi.advanceTimersByTime(resizeDebounceMs - 1);
    environment.resizeTo(520);
    vi.advanceTimersByTime(resizeDebounceMs - 1);
    expect(pageAhead.cancel).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);

    expect(pageAhead.cancel).toHaveBeenCalledTimes(1);
    expect(environment.resizeListenerCount()).toBe(1);
  });

  it('should register nothing and ask for nothing on the server render', () => {
    const { environment, measured, pageAhead, measuredListeners } = startPageWindow({ platform: 'server' });

    measured.emit();

    expect(measuredListeners()).toBe(0);
    expect(environment.resizeListenerCount()).toBe(0);
    expect(pageAhead.request).not.toHaveBeenCalled();
  });
});
