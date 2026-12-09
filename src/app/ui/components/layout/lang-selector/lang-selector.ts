import { Component, inject, output, ChangeDetectionStrategy } from '@angular/core';
import { UpperCasePipe } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { I18nService, SUPPORTED_LANGUAGES } from '../../../../infrastructure/services/i18n.service';
import { RoutingService } from '../../../../infrastructure/services/routing.service';
import { normalizeLanguageCode } from '../../../../domain/constants/languages';
import { TranslatePipe } from '../../../pipes/translate.pipe';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'website-lang-selector',
  imports: [UpperCasePipe, TranslatePipe],
  templateUrl: './lang-selector.html'
})
export class LangSelector {
  public readonly i18n = inject(I18nService);
  protected readonly ui = this.i18n.ui;
  public readonly languages = inject(SUPPORTED_LANGUAGES);
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly routingService = inject(RoutingService);

  public readonly languageChosen = output<void>();

  public changeLanguage(targetLang: string): void {
    const normalized = normalizeLanguageCode(targetLang);
    if (!this.languages.includes(normalized)) {
      return;
    }

    this.i18n.setLanguage(normalized);

    let currentRoute = this.activatedRoute;
    while (currentRoute.firstChild) {
      currentRoute = currentRoute.firstChild;
    }

    const location = currentRoute.snapshot.data['location'];
    const currentLocation = typeof location === 'string' ? location : '';

    if (currentLocation) {
      const translations = this.routingService.translationMap.get(currentLocation);
      const matchedTranslation = translations?.find((t) => t.lang === normalized);
      if (matchedTranslation) {
        this.router.navigate([matchedTranslation.url]);
        this.languageChosen.emit();
        return;
      }
    }

    this.router.navigate(['/', normalized]);
    this.languageChosen.emit();
  }
}
