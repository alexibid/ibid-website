import { ElementRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { CoverMotionState } from '../app/application/state/cover-motion.state';
import { StateService } from '../app/application/state/state.service';
import type { CmsRouteOrderEntry } from '../app/domain/models/cms.interface';
import { PageType } from '../app/domain/models/page-type.enum';
import { BookService } from '../app/application/state/book.service';
import { RoutingService } from '../app/infrastructure/services/routing.service';
import { BookNavigationDirective } from '../app/ui/directives/book-navigation.directive';
import {
  BOOK_NAVIGATION_FIXTURES,
  createBookNavigationHarness,
  type BookNavigationHarness,
  type RouterOutcome
} from './book-navigation.mock';

const { routes, desktopViewportWidth, desktopScrollWidth } = BOOK_NAVIGATION_FIXTURES;

export interface BookNavigationDirectiveFixture {
  readonly harness: BookNavigationHarness;
  readonly bookService: BookService;
  readonly coverMotion: CoverMotionState;
  readonly directive: BookNavigationDirective;
}

export interface BookNavigationDirectiveOptions {
  readonly outcome?: RouterOutcome;
  readonly isDesktop?: boolean;
  readonly pageType?: PageType;
}

function syncHarnessLinks(
  harness: BookNavigationHarness,
  url: string,
  pageType: PageType,
  isDesktop: boolean
): void {
  const slug = harness.stateService.resolveSlugFromUrl(url);
  const slugs: readonly string[] = routes.map(route => route.slug);
  const index = slugs.indexOf(slug);
  harness.stateService.prevLink.set(index > 0 ? '/' + slugs[index - 1] : null);
  harness.stateService.nextLink.set(index >= 0 && index < slugs.length - 1 ? '/' + slugs[index + 1] : null);
  harness.stateService.isDesktopCoverStage.set(isDesktop && pageType === PageType.Home);
  harness.stateService.isCoverStage.set(pageType === PageType.Home);
}

export function createBookNavigationDirective(
  url: string,
  scrollLeft: number,
  options?: BookNavigationDirectiveOptions
): BookNavigationDirectiveFixture {
  const outcome = options?.outcome ?? 'resolve';
  const isDesktop = options?.isDesktop ?? false;
  const pageType =
    options?.pageType ?? (url === '/' ? PageType.Home : url === '/exit' ? PageType.Exit : PageType.Chapter);
  const harness = createBookNavigationHarness(url, scrollLeft, outcome);
  if (isDesktop) {
    harness.stateService.isDesktop.set(true);
    harness.host.clientWidth = desktopViewportWidth;
    harness.host.scrollWidth = desktopScrollWidth;
  }
  syncHarnessLinks(harness, url, pageType, isDesktop);
  TestBed.configureTestingModule({
    providers: [
      { provide: ElementRef, useValue: new ElementRef(harness.host) },
      { provide: Router, useValue: harness.router },
      { provide: ActivatedRoute, useValue: harness.activatedRoute },
      { provide: StateService, useValue: harness.stateService },
      { provide: RoutingService, useValue: { routeOrder: signal<readonly CmsRouteOrderEntry[]>([]) } }
    ]
  });
  const bookService = TestBed.inject(BookService);
  const coverMotion = TestBed.inject(CoverMotionState);
  bookService.setRouteOrder([...routes]);
  bookService.activePageType.set(pageType);
  const directive = TestBed.runInInjectionContext(() => new BookNavigationDirective());
  directive.ngOnInit();
  return { harness, bookService, coverMotion, directive };
}
