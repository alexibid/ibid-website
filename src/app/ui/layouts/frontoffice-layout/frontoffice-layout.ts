import { Component, inject, ChangeDetectionStrategy, computed, effect, afterNextRender } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from '../../components/layout/header/header';
import { Footer } from '../../components/layout/footer/footer';
import { PageTurn } from '../../components/layout/page-turn/page-turn';
import { CoverMotion } from '../../components/layout/cover-motion/cover-motion';
import { GlobalAlertComponent } from '../../components/ui/global-alert/global-alert';
import { CookieNotice } from '../../components/ui/cookie-notice/cookie-notice';
import { NavigationState } from '../../../application/state/navigation.state';
import { CoverMotionState } from '../../../application/state/cover-motion.state';
import { BookService } from '../../../application/state/book.service';
import { SiteFacade } from '../../../application/facades/site.facade';
import { PageType } from '../../../domain/models/page-type.enum';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'website-frontoffice-layout',
  imports: [RouterOutlet, Header, Footer, PageTurn, CoverMotion, GlobalAlertComponent, CookieNotice],
  templateUrl: './frontoffice-layout.html',
  host: {
    class: 'frontoffice-layout',
    '[class.frontoffice-layout--cover]': 'navigation.isOnCover()',
    '[class.frontoffice-layout--cover-closed]': 'isCoverClosed()'
  }
})
export class FrontofficeLayout {
  public navigation = inject(NavigationState);
  private readonly coverMotion = inject(CoverMotionState);
  protected readonly bookService = inject(BookService);
  private readonly site = inject(SiteFacade);

  protected readonly isCoverClosed = computed(
    () => this.bookService.activePageType() === PageType.Home && !this.coverMotion.isOpen()
  );

  private readonly nextPageType = computed(() => {
    const nextLink = this.navigation.nextLink();
    return this.bookService.routesMetadata().find((route) => `/${route.slug}` === nextLink)?.type;
  });

  constructor() {
    afterNextRender(() => {
      this.site.applyDeferredPageStyles();
      this.site.startAnalytics();
    });
    effect(() => {
      const nextPageType = this.nextPageType();
      if (nextPageType) this.site.prefetchPageStyles(nextPageType);
    });
  }
}
