import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteFacade } from '../../../application/facades/site.facade';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'website-not-found',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './not-found.html',
  styleUrl: './not-found.scss'
})
export class NotFound {
  private readonly site = inject(SiteFacade);
  protected readonly ui = this.site.ui;
  protected readonly currentLang = this.site.currentLang;
}
