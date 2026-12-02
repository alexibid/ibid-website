import {Component, inject, HostBinding, signal, effect, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BookService } from '../../../../infrastructure/services/book.service';
import { StateService } from '../../../../application/state/state.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'website-page-turn',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './page-turn.html',
  host: {
    class: 'page-turn'
  }
})
export class PageTurn {
  public bookService = inject(BookService);
  public stateService = inject(StateService);
  public flippedNext = signal(false);
  public flippedPrev = signal(false);

  public state = computed(() => this.stateService.currentState());

  public leftPageNum = computed(() => {
    const s = this.state();
    if (s.page <= 0) return 0;
    return this.stateService.isDesktop() ? s.leftPage : s.page;
  });

  public rightPageNum = computed(() => {
    const s = this.state();
    if (s.page <= 0) return 0;
    return this.stateService.isDesktop() ? s.rightPage : s.page;
  });

  constructor() {
    effect((onCleanup) => {
      const isFlipping = this.bookService.isFlipping();
      const direction = this.bookService.flipDirection();

      if (!isFlipping) {
        this.flippedNext.set(false);
        this.flippedPrev.set(false);
        return;
      }

      let frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => this.turnLeaf(direction));
      });
      onCleanup(() => cancelAnimationFrame(frame));
    });
  }

  private turnLeaf(direction: number): void {
    this.flippedNext.set(direction === 1);
    this.flippedPrev.set(direction === -1);
  }

  @HostBinding('class.page-turn--to-cover') get isToCover() {
    return this.stateService.approachingCover();
  }

  @HostBinding('class.page-turn--from-cover') get isFromCover() {
    return this.stateService.isOnCover();
  }
}
