import { Injectable, signal, inject, effect } from '@angular/core';
import { Subject, type Observable } from 'rxjs';
import { PageType } from '../../domain/models/page-type.enum';
import type { FeatureSides } from '../../domain/models/book-layout.model';
import {
  type BookOutline, chapterIndexOf, chapterNumeralOf, startingPageOf, totalPagesOf
} from '../../domain/utils/book-outline.utils';
import { turnCoverDelayMs, turnTimingOf } from '../../domain/utils/page-turn-timing.utils';
import { BROWSER_ENVIRONMENT } from '../tokens/browser.tokens';
import { RoutingService } from '../../infrastructure/services/routing.service';

@Injectable({
  providedIn: 'root'
})
export class BookService {
  private readonly routingService = inject(RoutingService);
  private readonly environment = inject(BROWSER_ENVIRONMENT);
  private readonly chapterPageCounts = new Map<string, number>();
  private readonly numberedPageCounts = new Map<string, number>();
  private readonly routeTypes = new Map<string, PageType>();
  private flipTimer: ReturnType<typeof setTimeout> | undefined;
  private coverTimer: ReturnType<typeof setTimeout> | undefined;
  private revealTimer: ReturnType<typeof setTimeout> | undefined;

  private readonly pageCountsUpdatedState = signal<number>(0);
  private readonly activeChapterSlugState = signal<string>('');
  private readonly activePageTypeState = signal<PageType | null>(null);
  private readonly currentChapterPageState = signal<number>(1);
  private readonly isFlippingState = signal<boolean>(false);
  private readonly flipDirectionState = signal<number>(1);
  private readonly isContentCoveredState = signal<boolean>(false);
  private readonly featureSidesState = signal<FeatureSides>({ left: false, right: false });
  private readonly dynamicRouteOrderState = signal<string[]>([]);
  private readonly routesMetadataState = signal<{ slug: string; title: string; type: PageType }[]>([]);
  private readonly indexRevealRequestedState = signal<boolean>(false);

  public readonly pageCountsUpdated = this.pageCountsUpdatedState.asReadonly();
  public readonly activeChapterSlug = this.activeChapterSlugState.asReadonly();
  public readonly activePageType = this.activePageTypeState.asReadonly();
  public readonly currentChapterPage = this.currentChapterPageState.asReadonly();
  public readonly isFlipping = this.isFlippingState.asReadonly();
  public readonly flipDirection = this.flipDirectionState.asReadonly();
  public readonly isContentCovered = this.isContentCoveredState.asReadonly();
  public readonly featureSides = this.featureSidesState.asReadonly();
  public readonly dynamicRouteOrder = this.dynamicRouteOrderState.asReadonly();
  public readonly routesMetadata = this.routesMetadataState.asReadonly();
  public readonly indexRevealRequested = this.indexRevealRequestedState.asReadonly();

  private readonly navigationRequestSubject = new Subject<number>();
  public readonly navigationRequest: Observable<number> = this.navigationRequestSubject.asObservable();

  constructor() {
    effect(() => {
      const routes = this.routingService.routeOrder();
      if (routes.length === 0) return;
      this.setRouteOrder([...routes]);
    });
  }

  triggerFlip(direction: number): void {
    clearTimeout(this.flipTimer);
    this.flipDirectionState.set(direction);
    this.isFlippingState.set(true);
    clearTimeout(this.coverTimer);
    this.isContentCoveredState.set(false);
    this.coverTimer = setTimeout(() => this.isContentCoveredState.set(true), turnCoverDelayMs(direction));
    const { endMs, revealMs } = turnTimingOf(direction, this.environment.viewportWidth());
    clearTimeout(this.revealTimer);
    this.revealTimer = setTimeout(() => this.isContentCoveredState.set(false), revealMs);
    this.flipTimer = setTimeout(() => {
      this.flipTimer = undefined;
      this.isFlippingState.set(false);
    }, endMs);
  }

  setActiveChapter(slug: string): void {
    this.activeChapterSlugState.set(slug);
  }

  setActivePageType(type: PageType): void {
    this.activePageTypeState.set(type);
  }

  requestNavigation(direction: number): void {
    this.navigationRequestSubject.next(direction);
  }

  setCurrentPage(page: number): void {
    this.currentChapterPageState.set(page);
  }

  setFeatureSides(sides: FeatureSides): void {
    this.featureSidesState.set(sides);
  }

  requestIndexReveal(): void {
    this.indexRevealRequestedState.set(true);
  }

  dismissIndexReveal(): void {
    this.indexRevealRequestedState.set(false);
  }

  setRouteOrder(routes: { slug: string; title: string; type: PageType }[]): void {
    const slugs = routes.map(route => route.slug);
    this.dynamicRouteOrderState.set(slugs);
    this.routesMetadataState.set(routes);

    this.routeTypes.clear();
    routes.forEach(route => this.routeTypes.set(route.slug, route.type));
  }

  setPageCount(slug: string, count: number): void {
    const isNewNumbering = this.numberedPageCounts.get(slug) !== count;
    this.numberedPageCounts.set(slug, count);
    if (!this.storeMeasuredCount(slug, count) && isNewNumbering) {
      this.pageCountsUpdatedState.update(value => value + 1);
    }
  }

  setMeasuredPageCount(slug: string, count: number): void {
    this.storeMeasuredCount(slug, count);
  }

  private storeMeasuredCount(slug: string, count: number): boolean {
    if (this.chapterPageCounts.get(slug) === count) return false;
    this.chapterPageCounts.set(slug, count);
    this.pageCountsUpdatedState.update(value => value + 1);
    return true;
  }

  getChapterPages(slug: string): number {
    this.pageCountsUpdated();
    return this.chapterPageCounts.get(slug) || 1;
  }

  getChapterIndex(slug: string): number {
    return chapterIndexOf(this.outline(), slug);
  }

  getChapterNumeral(slug: string): string {
    return chapterNumeralOf(this.outline(), slug);
  }

  getStartingPage(slug: string): number {
    this.pageCountsUpdated();
    return startingPageOf(this.outline(), this.numberedPageCounts, slug);
  }

  getTotalPages(): number {
    this.pageCountsUpdated();
    return totalPagesOf(this.outline(), this.chapterPageCounts);
  }

  private outline(): BookOutline {
    return { order: this.dynamicRouteOrder(), types: this.routeTypes };
  }
}
