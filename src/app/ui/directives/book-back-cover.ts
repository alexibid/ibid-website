import { inject } from '@angular/core';
import { BookService } from '../../application/state/book.service';
import { turnCoverDelayMs } from '../../domain/utils/page-turn-timing.utils';
import { BROWSER_ENVIRONMENT } from '../../application/tokens/browser.tokens';
import { ViewportState } from '../../application/state/viewport.state';
import { CoverMotionState } from '../../application/state/cover-motion.state';
import { PageType } from '../../domain/models/page-type.enum';
import { BookFrontCoverHost } from './book-front-cover';

const BACK_COVER_EDGE_TOLERANCE_PX = 10;

export class BookBackCover {
  private readonly bookService = inject(BookService);
  private readonly viewport = inject(ViewportState);
  private readonly coverMotion = inject(CoverMotionState);
  private readonly environment = inject(BROWSER_ENVIRONMENT);
  private swapTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly host: BookFrontCoverHost) {}

  public isTurn(direction: number): boolean {
    if (!this.isOnPhoneExitPage()) return false;
    if (direction === 1) return this.isOnColumnBeforeBackCover();
    return direction === -1 && this.isOnLastColumn();
  }

  public turn(direction: number): void {
    this.moveBackCover(direction);
    if (this.prefersReducedMotion()) return this.swapColumn(direction);
    this.bookService.triggerFlip(direction);
    this.swapTimer = setTimeout(() => this.swapColumnAndRelease(direction), turnCoverDelayMs(direction));
  }

  public cancel(): void {
    clearTimeout(this.swapTimer);
  }

  private moveBackCover(direction: number): void {
    if (direction === 1) this.coverMotion.closeBack();
    else this.coverMotion.reopenBack();
  }

  private swapColumnAndRelease(direction: number): void {
    this.swapColumn(direction);
    this.coverMotion.endTurn();
  }

  private swapColumn(direction: number): void {
    this.host.element.scrollBy({ left: direction * this.host.element.clientWidth, behavior: 'instant' });
    this.host.updateCurrentPage();
    this.host.lockUntilScrollSettles();
  }

  private isOnPhoneExitPage(): boolean {
    return !this.viewport.isDesktop()
      && this.bookService.activePageType() === PageType.Exit;
  }

  private isOnColumnBeforeBackCover(): boolean {
    const total = this.bookService.getChapterPages(this.bookService.activeChapterSlug());
    return total > 1 && this.bookService.currentChapterPage() === total - 1;
  }

  private isOnLastColumn(): boolean {
    const { scrollLeft, clientWidth, scrollWidth } = this.host.element;
    return scrollLeft + clientWidth >= scrollWidth - BACK_COVER_EDGE_TOLERANCE_PX && scrollLeft > 0;
  }

  private prefersReducedMotion(): boolean {
    return this.environment.prefersReducedMotion();
  }
}
