import { Component, ChangeDetectionStrategy, ElementRef, effect, inject, signal, viewChild } from '@angular/core';
import { ClickOutsideDirective } from '../../../directives/click-outside.directive';
import { CoverAutoOpenState } from '../../../../application/state/cover-auto-open.state';
import { TextSizeService } from '../../../../infrastructure/services/text-size.service';
import { I18nService } from '../../../../infrastructure/services/i18n.service';
import { TranslatePipe } from '../../../pipes/translate.pipe';
import { LangSelector } from '../lang-selector/lang-selector';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'website-settings',
  imports: [TranslatePipe, LangSelector],
  templateUrl: './settings.html',
  host: {
    class: 'settings',
    '(document:keydown.escape)': 'dismiss()',
    '(focusout)': 'closeWhenFocusLeaves($event)',
    '(websiteClickOutside)': 'close()'
  },
  hostDirectives: [{ directive: ClickOutsideDirective, outputs: ['websiteClickOutside'] }]
})
export class Settings {
  protected readonly textSize = inject(TextSizeService);
  protected readonly ui = inject(I18nService).ui;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');

  private readonly coverAutoOpen = inject(CoverAutoOpenState);

  protected readonly isOpen = signal(false);

  constructor() {
    effect(() => {
      if (this.isOpen()) this.coverAutoOpen.cancel();
    });
  }

  protected toggle(): void {
    this.isOpen.update((open) => !open);
  }

  protected close(): void {
    this.isOpen.set(false);
  }

  protected dismiss(): void {
    if (!this.isOpen()) return;
    this.close();
    this.trigger().nativeElement.focus();
  }

  protected closeWhenFocusLeaves(event: FocusEvent): void {
    const nextFocus = event.relatedTarget;
    if (nextFocus instanceof Node && !this.host.nativeElement.contains(nextFocus)) this.close();
  }
}
