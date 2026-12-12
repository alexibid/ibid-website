import {
  ChangeDetectionStrategy, Component, OnDestroy, computed, inject, input
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { NavigationState } from '../../../../application/state/navigation.state';
import { ViewportState } from '../../../../application/state/viewport.state';
import { CoverMotionState } from '../../../../application/state/cover-motion.state';
import { BookService } from '../../../../application/state/book.service';
import { SiteFacade } from '../../../../application/facades/site.facade';
import { PageType } from '../../../../domain/models/page-type.enum';
import { TranslatePipe } from '../../../pipes/translate.pipe';
import { PageTurn } from '../page-turn/page-turn';

export {
  syncAllChapterPageCounts,
  recordMeasuredChapterPage,
  type BookPaginationDeps,
  type ChapterEstimator
} from '../../../../application/state/chapter-page-counts';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'website-footer',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './footer.html'
})
export class Footer implements OnDestroy {
  public readonly navigation = inject(NavigationState);
  private readonly viewport = inject(ViewportState);
  public readonly bookService = inject(BookService);
  private readonly coverMotion = inject(CoverMotionState);
  protected readonly site = inject(SiteFacade);
  public readonly pageTurn = input.required<PageTurn>();

  public readonly canGoPrev = computed(() => {
    const page = this.bookService.currentChapterPage();
    const isDesktopHomeOpen = this.navigation.isDesktopCoverStage() && this.coverMotion.isOpen();
    return page > 1 || isDesktopHomeOpen || !!this.navigation.prevLink();
  });

  public readonly canGoNext = computed(() => {
    this.bookService.pageCountsUpdated();
    const page = this.bookService.currentChapterPage();
    const total = this.bookService.getChapterPages(this.bookService.activeChapterSlug());
    const isDesktop = this.viewport.isDesktop();
    const isDesktopHomeClosed = this.navigation.isDesktopCoverStage() && !this.coverMotion.isOpen();
    const hasMorePages = isDesktop ? page + 1 < total : page < total;
    return hasMorePages || isDesktopHomeClosed || !!this.navigation.nextLink();
  });

  ngOnDestroy(): void {
    this.navigation.cancelScheduledNavigation();
  }

  public navigatePage(direction: number): void {
    if (this.navigation.isTransitioning()) return;
    if (direction === -1 && !this.canGoPrev()) return;
    if (direction === 1 && !this.canGoNext()) return;
    this.bookService.requestNavigation(direction);
  }

  public navigateChapter(link: string | null, direction: number): void {
    if (!link || this.bookService.isFlipping() || this.navigation.isTransitioning()) return;
    if (direction === -1) {
      const slug = this.navigation.resolveSlugFromUrl(link);
      const target = this.bookService.routesMetadata().find(route => route.slug === slug);
      if (target?.type === PageType.Home) this.coverMotion.open();
    }
    this.navigation.navigateWithFlip(link, direction, { state: { turnDirection: direction } });
  }
}
