import { Component, ChangeDetectionStrategy, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { Settings } from '../settings/settings';
import { BookmarkNav } from '../bookmark-nav/bookmark-nav';
import { ClickOutsideDirective } from '../../../directives/click-outside.directive';
import { BookService } from '../../../../infrastructure/services/book.service';
import { RoutingService } from '../../../../infrastructure/services/routing.service';
import { PageType } from '../../../../domain/models/page-type.enum';
import { I18nService } from '../../../../infrastructure/services/i18n.service';
import { TranslatePipe } from '../../../pipes/translate.pipe';

interface CurrentChapter {
  readonly numeral: string;
  readonly title: string;
}

type MenuState = 'closed' | 'previewing' | 'pinned';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'website-header',
  imports: [TranslatePipe, Settings, BookmarkNav, ClickOutsideDirective],
  templateUrl: './header.html',
  host: {
    '(document:keydown.escape)': 'dismissMenu()'
  }
})
export class Header {
  private readonly bookService = inject(BookService);
  private readonly routingService = inject(RoutingService);
  private readonly menuState = signal<MenuState>('closed');
  private readonly menuTrigger = viewChild.required<ElementRef<HTMLButtonElement>>('menuTrigger');

  protected readonly ui = inject(I18nService).ui;
  protected readonly isMenuOpen = computed(() => this.menuState() !== 'closed');
  protected readonly currentChapter = computed(() => this.findChapter(this.bookService.activeChapterSlug()));

  private findChapter(slug: string): CurrentChapter | undefined {
    this.bookService.routesMetadata();
    if (!this.routingService.hasPage(slug, PageType.Chapter)) return undefined;
    const page = this.routingService.getPage(slug);
    return {
      numeral: this.bookService.getChapterNumeral(slug) || page.metadata?.location || '',
      title: page.title
    };
  }

  protected toggleMenu(): void {
    this.menuState.update((state) => (state === 'pinned' ? 'closed' : 'pinned'));
  }

  protected previewMenu(event: PointerEvent): void {
    if (event.pointerType === 'mouse' && this.menuState() === 'closed') {
      this.menuState.set('previewing');
    }
  }

  protected endPreview(event: PointerEvent): void {
    if (event.pointerType === 'mouse' && this.menuState() === 'previewing') {
      this.menuState.set('closed');
    }
  }

  protected pinPreview(): void {
    if (this.menuState() === 'previewing') {
      this.menuState.set('pinned');
    }
  }

  protected closeWhenFocusLeaves(event: FocusEvent): void {
    const container = event.currentTarget;
    const nextFocus = event.relatedTarget;
    const staysInside = container instanceof Node && nextFocus instanceof Node && container.contains(nextFocus);
    if (!staysInside && nextFocus !== null) {
      this.closeMenu();
    }
  }

  protected dismissMenu(): void {
    if (!this.isMenuOpen()) return;
    this.closeMenu();
    this.menuTrigger().nativeElement.focus();
  }

  protected closeMenu(): void {
    this.menuState.set('closed');
  }
}
