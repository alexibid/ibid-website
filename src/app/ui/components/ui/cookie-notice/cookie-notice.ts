import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteFacade } from '../../../../application/facades/site.facade';
import { TranslatePipe } from '../../../pipes/translate.pipe';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'website-cookie-notice',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './cookie-notice.html'
})
export class CookieNotice {
  protected readonly site = inject(SiteFacade);
}
