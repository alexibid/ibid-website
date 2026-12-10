import { Injectable, signal, inject, effect } from '@angular/core';
import { Subject } from 'rxjs';
import { PageType } from '../../domain/models/page-type.enum';
import type { FeatureSides } from '../../domain/models/book-layout.model';
import {
  type BookOutline, chapterIndexOf, chapterNumeralOf, startingPageOf, totalPagesOf
} from '../../domain/utils/book-outline.utils';
import { turnCoverDelayMs, turnTimingOf } from '../../domain/utils/page-turn-timing.utils';
import { readViewportWidth } from '../../infrastructure/services/book-layout-measure';
import { RoutingService } from '../../infrastructure/services/routing.service';

@Injectable({
  providedIn: 'root'
})
export class BookService {
  private readonly routingService = inject(RoutingService);
  private readonly chapterPageCounts = new Map<string, number>();
  private readonly numberedPageCounts = new Map<string, number>();
  private readonly routeTypes = new Map<string, PageType>();
  private flipTimer: ReturnType<typeof setTimeout> | undefined;
  private coverTimer: ReturnType<typeof setTimeout> | undefined;
  private revealTimer: ReturnType<typeof setTimeout> | undefined;

  public readonly pageCountsUpdated = signal<number>(0);
  public readonly activeChapterSlug = signal<string>('');
  public readonly activePageType = signal<PageType | null>(null);
  public readonly currentChapterPage = signal<number>(1);
  public readonly isFlipping = signal<boolean>(false);
  public readonly flipDirection = signal<number>(1);
  public readonly isContentCovered = signal<boolean>(false);
  public readonly featureSides = signal<FeatureSides>({ left: false, right: false });
  public readonly dynamicRouteOrder = signal<string[]>([]);
  public readonly routesMetadata = signal<{ slug: string; title: string; type: PageType }[]>([]);
  public readonly indexRevealRequested = signal<boolean>(false);

  public readonly navigationRequest = new Subject<number>();

  constructor() {
    effect(() => {
      const routes = this.routingService.routeOrder();
      if (routes.length === 0) return;
      this.setRouteOrder([...routes]);
    });
  }

  triggerFlip(direction: number): void {
    clearTimeout(this.flipTimer);
    this.flipDirection.set(direction);
    this.isFlipping.set(true);
    clearTimeout(this.coverTimer);
    this.isContentCovered.set(false);
    this.coverTimer = setTimeout(() => this.isContentCovered.set(true), turnCoverDelayMs(direction));
    const { endMs, revealMs } = turnTimingOf(direction, readViewportWidth());
    clearTimeout(this.revealTimer);
    this.revealTimer = setTimeout(() => this.isContentCovered.set(false), revealMs);
    this.flipTimer = setTimeout(() => {
      this.flipTimer = undefined;
      this.isFlipping.set(false);
    }, endMs);
  }

  setActiveChapter(slug: string): void {
    this.activeChapterSlug.set(slug);
  }

  setCurrentPage(page: number): void {
    this.currentChapterPage.set(page);
  }

  setFeatureSides(sides: FeatureSides): void {
    this.featureSides.set(sides);
  }

  requestIndexReveal(): void {
    this.indexRevealRequested.set(true);
  }

  dismissIndexReveal(): void {
    this.indexRevealRequested.set(false);
  }

  setRouteOrder(routes: { slug: string; title: string; type: PageType }[]): void {
    const slugs = routes.map(route => route.slug);
    this.dynamicRouteOrder.set(slugs);
    this.routesMetadata.set(routes);

    this.routeTypes.clear();
    routes.forEach(route => this.routeTypes.set(route.slug, route.type));
  }

  setPageCount(slug: string, count: number): void {
    const isNewNumbering = this.numberedPageCounts.get(slug) !== count;
    this.numberedPageCounts.set(slug, count);
    if (!this.storeMeasuredCount(slug, count) && isNewNumbering) {
      this.pageCountsUpdated.update(value => value + 1);
    }
  }

  setMeasuredPageCount(slug: string, count: number): void {
    this.storeMeasuredCount(slug, count);
  }

  private storeMeasuredCount(slug: string, count: number): boolean {
    if (this.chapterPageCounts.get(slug) === count) return false;
    this.chapterPageCounts.set(slug, count);
    this.pageCountsUpdated.update(value => value + 1);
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
