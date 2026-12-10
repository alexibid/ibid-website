import { Injectable, Signal, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { I18nService, SUPPORTED_LANGUAGES } from '../../infrastructure/services/i18n.service';
import { ErrorType, UiErrorService } from '../../infrastructure/services/ui-error.service';
import { TextSizeLimit, TextSizeService } from '../../infrastructure/services/text-size.service';
import { PageStylesheetService } from '../../infrastructure/services/page-stylesheet.service';
import { PageType } from '../../domain/models/page-type.enum';

@Injectable({ providedIn: 'root' })
export class SiteFacade {
  private readonly i18n = inject(I18nService);
  private readonly uiError = inject(UiErrorService);
  private readonly textSize = inject(TextSizeService);
  private readonly stylesheets = inject(PageStylesheetService);

  public readonly languages: readonly string[] = inject(SUPPORTED_LANGUAGES);
  public readonly currentLang: Signal<string> = this.i18n.currentLangCode.asReadonly();
  public readonly ui: Signal<unknown> = this.i18n.ui;
  public readonly alert: Signal<ErrorType> = this.uiError.currentError.asReadonly();
  public readonly isTextSmallest: Signal<boolean> = this.textSize.isSmallest;
  public readonly isTextLargest: Signal<boolean> = this.textSize.isLargest;
  public readonly textSizeLimit: Signal<TextSizeLimit> = this.textSize.reachedLimit;
  public readonly textResized: Observable<void> = this.textSize.resized.asObservable();

  public setLanguage(lang: string): void {
    this.i18n.setLanguage(lang);
  }

  public clearAlert(): void {
    this.uiError.clearError();
  }

  public increaseTextSize(): void {
    this.textSize.increase();
  }

  public decreaseTextSize(): void {
    this.textSize.decrease();
  }

  public applyDeferredPageStyles(): void {
    this.stylesheets.applyDeferredMedia();
  }

  public prefetchPageStyles(type: PageType): void {
    this.stylesheets.prefetchFor(type);
  }
}
