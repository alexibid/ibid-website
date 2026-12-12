import { Component, DestroyRef, computed, effect, inject, input, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BookFacade } from '../../../application/facades/book.facade';
import { SiteFacade } from '../../../application/facades/site.facade';
import { StateService } from '../../../application/state/state.service';
import { CoverAutoOpenState } from '../../../application/state/cover-auto-open.state';
import { BookService } from '../../../application/state/book.service';
import { estimateChapterPageCount } from '../chapter/chapter';
import { BookNavigationDirective } from '../../directives/book-navigation.directive';
import { scrollToLastPage } from '../../directives/book-page-scroll';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { SafeHtmlPipe } from '../../pipes/safe-html.pipe';
import { PicturePreviewsDirective } from '../../directives/picture-previews.directive';
import { Cover } from '../../components/cover/cover';

const INDEX_LOCATION = 'index';
const INDEX_SECTION_ID = 'menu';
const COVER_TO_INDEX_DELAY_MS = 4000;

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'website-home',
  imports: [RouterLink, TranslatePipe, SafeHtmlPipe, PicturePreviewsDirective, Cover],
  templateUrl: './home.html',
  hostDirectives: [{
    directive: BookNavigationDirective,
    outputs: ['pageMeasured']
  }],
  host: {
    class: 'book-page',
    '(pageMeasured)': 'onPageMeasured($event)'
  }
})
export class Home {
  public readonly lang = input<string>();
  public readonly location = input<string>();
  private readonly nav = inject(BookNavigationDirective);
  public readonly bookService = inject(BookService);
  public readonly book = inject(BookFacade);
  private readonly site = inject(SiteFacade);
  protected readonly ui = this.site.ui;
  public readonly stateService = inject(StateService);
  private readonly coverAutoOpen = inject(CoverAutoOpenState);
  private readonly destroyRef = inject(DestroyRef);

  public readonly sections = this.book.sections;
  protected readonly needsBlankPage = this.nav.needsBlankPage.asReadonly();
  protected readonly isIndexPage = computed(() => this.location() === INDEX_LOCATION);
  protected readonly coverUrl = computed(() => `/${this.site.currentLang()}`);

  public previousUrl(event: MouseEvent): void {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    this.nav.handleNavigation(-1);
  }

  constructor() {
    effect(() => {
      const lang = this.site.currentLang();
      void this.book.loadHomeSections(lang);
    });

    effect(() => {
      const order = this.bookService.dynamicRouteOrder();
      const sections = this.sections();
      this.stateService.isDesktop();
      if (order.length > 0 && sections.length > 0 && this.stateService.isBrowser) {
        void this.book.syncBookPagination(this.nav.hostEl, estimateChapterPageCount);
      }
    });

    effect((onCleanup) => {
      const sections = this.sections();
      if (sections.length > 0 && this.stateService.isBrowser) {
        this.nav.resetBlankPage();
        this.positionInitialPage();
        const rafId = requestAnimationFrame(() => this.positionInitialPage());
        const timerId = setTimeout(() => {
          this.positionInitialPage();
          this.nav.measurePage();
        }, 100);
        onCleanup(() => {
          cancelAnimationFrame(rafId);
          clearTimeout(timerId);
        });
      }
    });

    this.scheduleIndexReveal();
    this.destroyRef.onDestroy(() => this.coverAutoOpen.cancel());
  }

  private scheduleIndexReveal(): void {
    effect((onCleanup) => {
      if (this.sections().length === 0 || !this.stateService.isBrowser) return;
      if (this.isIndexPage() && this.bookService.indexRevealRequested()) {
        const requestedId = setTimeout(() => this.revealRequestedIndex());
        onCleanup(() => clearTimeout(requestedId));
        return;
      }
      if (!this.coverAutoOpen.isPending()) return;
      const stopListening = this.coverAutoOpen.listenForUserInput();
      const timerId = setTimeout(() => this.openCoverToIndex(), COVER_TO_INDEX_DELAY_MS);
      onCleanup(() => {
        clearTimeout(timerId);
        stopListening();
      });
    });
  }

  private openCoverToIndex(): void {
    this.coverAutoOpen.finish();
    this.nav.revealSectionFromCover(INDEX_SECTION_ID);
  }

  private revealRequestedIndex(): void {
    this.bookService.dismissIndexReveal();
    this.nav.revealSection(INDEX_SECTION_ID);
  }

  private positionInitialPage(): void {
    if (this.nav.hasFragment) {
      this.nav.triggerScroll();
      return;
    }
    if (this.nav.isTurningBack()) {
      const host = this.nav.hostEl;
      const totalCols = host.clientWidth > 0 ? Math.max(1, this.nav.columnsIn(host.scrollWidth)) : 1;
      scrollToLastPage(host, totalCols, this.stateService.isDesktop());
      this.nav.updateCurrentPage();
      return;
    }
    this.nav.scrollToStart();
  }

  protected onPageMeasured(totalCols: number): void {
    this.bookService.setPageCount(this.nav.currentSlug, totalCols);
    void this.book.syncBookPagination(this.nav.hostEl, estimateChapterPageCount);
  }
}
