import {Component, inject, signal, effect, computed, ChangeDetectionStrategy } from '@angular/core';
import { BookService } from '../../../../application/state/book.service';
import { ViewportState } from '../../../../application/state/viewport.state';
import { NavigationState } from '../../../../application/state/navigation.state';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'website-page-turn',
  templateUrl: './page-turn.html',
  host: {
    class: 'page-turn',
    '[class.page-turn--to-cover]': 'navigation.approachingCover()',
    '[class.page-turn--from-cover]': 'navigation.isOnCover()'
  }
})
export class PageTurn {
  public bookService = inject(BookService);
  public viewport = inject(ViewportState);
  public navigation = inject(NavigationState);
  public flippedNext = signal(false);
  public flippedPrev = signal(false);

  public state = computed(() => this.navigation.currentState());

  public leftPageNum = computed(() => {
    const s = this.state();
    if (s.page <= 0) return 0;
    return this.viewport.isDesktop() ? s.leftPage : s.page;
  });

  public rightPageNum = computed(() => {
    const s = this.state();
    if (s.page <= 0) return 0;
    return this.viewport.isDesktop() ? s.rightPage : s.page;
  });

  constructor() {
    effect((onCleanup) => {
      const isFlipping = this.bookService.isFlipping();
      const direction = this.bookService.flipDirection();

      this.flippedNext.set(false);
      this.flippedPrev.set(false);

      if (!isFlipping) return;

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
}
