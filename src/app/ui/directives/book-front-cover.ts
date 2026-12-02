import { inject } from '@angular/core';
import { BookService } from '../../infrastructure/services/book.service';
import { StateService } from '../../application/state/state.service';
import { CoverMotionState } from '../../application/state/cover-motion.state';
import { PageType } from '../../domain/models/page-type.enum';

const COVER_EDGE_TOLERANCE_PX = 10;

export interface BookFrontCoverHost {
  readonly element: HTMLElement;
  updateCurrentPage(): void;
  lockUntilScrollSettles(): void;
  scrollToStart(): void;
}

export class BookFrontCover {
  private readonly bookService = inject(BookService);
  private readonly stateService = inject(StateService);
  private readonly coverMotion = inject(CoverMotionState);

  constructor(private readonly host: BookFrontCoverHost) {}

  public isTurn(direction: number): boolean {
    if (!this.stateService.isCoverStage()) return false;
    const isOpen = this.coverMotion.isOpen();
    if (direction === 1) return !isOpen;
    return direction === -1 && isOpen && this.isOnFirstPageAfterCover();
  }

  public turn(direction: number): void {
    if (direction === 1) this.openCover();
    else this.coverMotion.close();
    this.host.updateCurrentPage();
    this.host.lockUntilScrollSettles();
  }

  public settleAfterLanding(): void {
    if (!this.stateService.isCoverStage()) return;
    this.host.scrollToStart();
    this.coverMotion.endTurn();
  }

  public keepOpenWhenEntering(slug: string): void {
    const target = this.bookService.routesMetadata().find(route => route.slug === slug);
    if (target?.type !== PageType.Home) return;
    this.coverMotion.open();
  }

  public align(): void {
    if (!this.stateService.isCoverStage()) return;
    const isOnCoverSpread = this.host.element.scrollLeft < COVER_EDGE_TOLERANCE_PX;
    if (this.coverMotion.isOpen() && isOnCoverSpread) return this.scrollPastCover();
    if (!isOnCoverSpread) this.coverMotion.open();
  }

  private openCover(): void {
    this.coverMotion.open();
    this.host.element.scrollTo({ left: this.host.element.clientWidth, behavior: 'instant' });
  }

  private isOnFirstPageAfterCover(): boolean {
    const { scrollLeft, clientWidth } = this.host.element;
    return scrollLeft - clientWidth < COVER_EDGE_TOLERANCE_PX;
  }

  private scrollPastCover(): void {
    const { clientWidth, scrollWidth } = this.host.element;
    const left = this.stateService.isDesktop() ? Math.max(clientWidth, scrollWidth - clientWidth) : clientWidth;
    this.host.element.scrollTo({ left, behavior: 'instant' });
  }
}
