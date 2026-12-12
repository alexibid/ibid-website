import { TestBed } from '@angular/core/testing';
import {
  createBookMeasurerFake,
  createBrowserEnvironmentFake
} from '../../../mocks/browser-fakes.mock';
import { createBookNavigationDirective } from '../../../mocks/book-navigation-directive.mock';
import { ChapterPageAddress } from '../pages/chapter/chapter-page-address';

function startDirective(platform: 'browser' | 'server') {
  const environment = createBrowserEnvironmentFake({ platform });
  const measurer = createBookMeasurerFake();
  const fixture = createBookNavigationDirective('/chapter-one', 0, { environment, measurer });
  fixture.bookService.setActiveChapter('');
  return { ...fixture, environment, measurer };
}

describe('BookNavigationDirective on the server render', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('should do no browser work after the view is ready: no chapter, no resize listener, no measuring', () => {
    const { directive, bookService, environment, measurer } = startDirective('server');

    directive.ngAfterViewInit();
    directive.updateCurrentPage();

    expect(bookService.activeChapterSlug()).toBe('');
    expect(environment.resizeListenerCount()).toBe(0);
    expect(measurer.readFeatureSides).not.toHaveBeenCalled();
  });

  it('should set the chapter, listen to resizes and measure the page in the browser', () => {
    const { directive, bookService, environment, measurer } = startDirective('browser');

    directive.ngAfterViewInit();
    directive.updateCurrentPage();

    expect(bookService.activeChapterSlug()).toBe('chapter-one');
    expect(environment.resizeListenerCount()).toBe(1);
    expect(measurer.readFeatureSides).toHaveBeenCalled();
    directive.ngOnDestroy();
  });

  it.each([
    { platform: 'server', followers: 0 },
    { platform: 'browser', followers: 1 }
  ] as const)('should follow the page address of a chapter only in the browser: $platform', ({ platform, followers }) => {
    const { directive, harness } = startDirective(platform);
    const listening = harness.activatedRoute.fragment.observers.length;

    TestBed.runInInjectionContext(() => new ChapterPageAddress(directive).start());

    expect(harness.activatedRoute.fragment.observers.length - listening).toBe(followers);
    directive.ngOnDestroy();
  });
});
