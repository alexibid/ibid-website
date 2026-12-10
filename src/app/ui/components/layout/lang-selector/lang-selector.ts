import { Component, inject, output, ChangeDetectionStrategy } from '@angular/core';
import { UpperCasePipe } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { SiteFacade } from '../../../../application/facades/site.facade';
import { BookFacade } from '../../../../application/facades/book.facade';
import { normalizeLanguageCode } from '../../../../domain/constants/languages';
import { TranslatePipe } from '../../../pipes/translate.pipe';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'website-lang-selector',
  imports: [UpperCasePipe, TranslatePipe],
  templateUrl: './lang-selector.html'
})
export class LangSelector {
  private readonly site = inject(SiteFacade);
  private readonly book = inject(BookFacade);
  protected readonly ui = this.site.ui;
  protected readonly currentLang = this.site.currentLang;
  public readonly languages = this.site.languages;
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);

  public readonly languageChosen = output<void>();

  public changeLanguage(targetLang: string): void {
    const normalized = normalizeLanguageCode(targetLang);
    if (!this.languages.includes(normalized)) {
      return;
    }

    this.site.setLanguage(normalized);

    let currentRoute = this.activatedRoute;
    while (currentRoute.firstChild) {
      currentRoute = currentRoute.firstChild;
    }

    const location = currentRoute.snapshot.data['location'];
    const currentLocation = typeof location === 'string' ? location : '';

    if (currentLocation) {
      const matchedTranslation = this.book.addressesOf(currentLocation).find((t) => t.lang === normalized);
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
