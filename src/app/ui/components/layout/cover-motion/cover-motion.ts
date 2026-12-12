import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Cover } from '../../cover/cover';
import { CoverMotionState } from '../../../../application/state/cover-motion.state';
import { ViewportState } from '../../../../application/state/viewport.state';
import { NavigationState } from '../../../../application/state/navigation.state';
import { BookService } from '../../../../application/state/book.service';
import { PageType } from '../../../../domain/models/page-type.enum';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'website-cover-motion',
  imports: [Cover],
  templateUrl: './cover-motion.html',
  host: {
    class: 'cover-motion',
    'aria-hidden': 'true',
    '[class.cover-motion--home]': 'isHome()',
    '[class.cover-motion--open]': 'coverMotion.isOpen()'
  }
})
export class CoverMotion {
  protected readonly coverMotion = inject(CoverMotionState);
  protected readonly viewport = inject(ViewportState);
  protected readonly navigation = inject(NavigationState);
  private readonly bookService = inject(BookService);

  protected readonly isHome = computed(() => this.bookService.activePageType() === PageType.Home);

  protected settleSlide(event: TransitionEvent): void {
    if (event.target !== event.currentTarget || !this.viewport.isDesktop()) return;
    if (this.coverMotion.isOpen()) return;
    this.coverMotion.land();
  }

  protected settleLeaf(event: TransitionEvent): void {
    if (event.target !== event.currentTarget || this.viewport.isDesktop()) return;
    if (this.coverMotion.isOpen()) return this.coverMotion.endTurn();
    this.coverMotion.land();
    this.coverMotion.endTurn();
  }
}
