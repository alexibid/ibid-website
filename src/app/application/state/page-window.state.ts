import { Injectable, computed, inject } from '@angular/core';
import { type PageWindowInput, pageAheadOf, pageWindowOf } from '../../domain/utils/page-window.utils';
import { BookService } from '../../infrastructure/services/book.service';
import { StateService } from './state.service';

@Injectable({ providedIn: 'root' })
export class PageWindowState {
  private readonly bookService = inject(BookService);
  private readonly stateService = inject(StateService);

  private readonly windowInput = computed<PageWindowInput>(() => ({
    current: this.bookService.currentChapterPage(),
    total: this.bookService.getChapterPages(this.bookService.activeChapterSlug()),
    isDesktop: this.stateService.isDesktop(),
    direction: this.bookService.flipDirection()
  }));

  public readonly pages = computed(() => pageWindowOf(this.windowInput()));
  public readonly ahead = computed(() => pageAheadOf(this.windowInput()));

  public contains(first: number, last: number): boolean {
    return this.pages().some(page => page >= first && page <= last);
  }

  public containsAhead(first: number, last: number): boolean {
    return this.ahead().some(page => page >= first && page <= last);
  }
}
