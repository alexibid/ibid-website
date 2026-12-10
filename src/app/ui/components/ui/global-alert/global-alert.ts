import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy, Component, ElementRef, PLATFORM_ID, computed, effect, inject, viewChild
} from '@angular/core';
import { SiteFacade } from '../../../../application/facades/site.facade';

interface AlertText {
  readonly title: string;
  readonly message: string;
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null;
}

function isAlertText(value: unknown): value is AlertText {
  return isRecord(value) && typeof value['title'] === 'string' && typeof value['message'] === 'string';
}

function textOf(translations: unknown, key: string): AlertText | undefined {
  const entry = isRecord(translations) ? translations[key] : undefined;
  return isAlertText(entry) ? entry : undefined;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'website-global-alert',
  imports: [],
  templateUrl: './global-alert.html'
})
export class GlobalAlertComponent {
  private readonly site = inject(SiteFacade);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly alertDialog = viewChild<ElementRef<HTMLDialogElement>>('alertDialog');
  private focusedBeforeOpen: HTMLElement | undefined;
  
  protected readonly alertData = computed(() => {
    const errType = this.site.alert();
    if (!errType) return null;
    
    const translations = this.site.ui();
    const message = textOf(translations, errType) ?? textOf(translations, 'error-generic');
    if (!message) return null;

    const close = isRecord(translations) && typeof translations['close'] === 'string' ? translations['close'] : '';
    return { ...message, close };
  });

  constructor() {
    effect(() => this.openDialog(this.alertDialog()?.nativeElement));
  }

  protected closeAlert(): void {
    this.site.clearAlert();
    this.focusedBeforeOpen?.focus();
    this.focusedBeforeOpen = undefined;
  }

  private openDialog(dialog: HTMLDialogElement | undefined): void {
    if (!this.isBrowser || !dialog || dialog.open) return;
    const active = document.activeElement;
    this.focusedBeforeOpen = active instanceof HTMLElement ? active : undefined;
    dialog.showModal();
  }
}
