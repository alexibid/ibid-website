import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { BookService } from '../../../../infrastructure/services/book.service';
import { RoutingService } from '../../../../infrastructure/services/routing.service';
import { PageNumbersService } from '../../../../infrastructure/services/page-numbers.service';
import { CoverAutoOpenState } from '../../../../application/state/cover-auto-open.state';
import { I18nService } from '../../../../infrastructure/services/i18n.service';
import { PageType } from '../../../../domain/models/page-type.enum';
import { PageLocation } from '../../../../domain/models/cms.interface';

interface BookmarkDestination {
  readonly path: string;
  readonly title: string;
  readonly chapterNumeral: string;
  readonly page: string;
  readonly accessibleName: string;
  readonly isIndex: boolean;
}

const COVER_LOCATION: PageLocation = 'front-cover';
const INDEX_LOCATION: PageLocation = 'index';
const NO_CHAPTER = '';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'website-bookmark-nav',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './bookmark-nav.html',
  host: {
    class: 'bookmark-nav-anchor'
  }
})
export class BookmarkNav {
  public readonly isOpen = input.required<boolean>();
  public readonly destinationChosen = output<void>();

  private readonly bookService = inject(BookService);
  private readonly routingService = inject(RoutingService);
  private readonly i18n = inject(I18nService);
  private readonly pageNumbers = inject(PageNumbersService);
  private readonly coverAutoOpen = inject(CoverAutoOpenState);

  protected readonly exactMatch = { exact: true } as const;
  protected readonly coverDestinations = computed(() =>
    this.findHomeDestinations(COVER_LOCATION, this.i18n.currentLangCode())
  );
  protected readonly indexDestinations = computed(() =>
    this.findHomeDestinations(INDEX_LOCATION, this.i18n.currentLangCode())
  );
  protected readonly indexTitle = computed(() => this.indexDestinations()[0]?.title ?? '');
  protected readonly destinations = computed(() => [
    ...this.coverDestinations(),
    ...this.indexDestinations(),
    ...this.findBookPages()
  ]);

  constructor() {
    effect(() => {
      if (this.isOpen()) this.coverAutoOpen.cancel();
    });
  }

  protected chooseDestination(destination: BookmarkDestination): void {
    if (destination.isIndex) {
      this.bookService.requestIndexReveal();
    } else {
      this.bookService.dismissIndexReveal();
    }
    this.destinationChosen.emit();
  }

  private findBookPages(): readonly BookmarkDestination[] {
    return this.bookService
      .routesMetadata()
      .filter((route) => route.type !== PageType.Home)
      .map((route) => this.toPageDestination(route.title, route.slug, route.type));
  }

  private toPageDestination(title: string, slug: string, type: PageType): BookmarkDestination {
    const chapterNumeral = this.chapterNumeralOf(slug, type);
    const page = this.pageNumbers.labelOf(slug);
    const name = chapterNumeral ? `${chapterNumeral} ${title}` : title;
    return {
      path: '/' + slug,
      title,
      chapterNumeral,
      page,
      accessibleName: `${name}, ${page}`,
      isIndex: false
    };
  }

  private chapterNumeralOf(slug: string, type: PageType): string {
    return type === PageType.Chapter ? this.bookService.getChapterNumeral(slug) : NO_CHAPTER;
  }

  private findHomeDestinations(location: PageLocation, lang: string): readonly BookmarkDestination[] {
    if (this.bookService.routesMetadata().length === 0) return [];
    const links = this.routingService.translationMap.get(location) ?? [];
    return links
      .filter((link) => link.lang === lang)
      .map((link) => link.url.slice(1))
      .filter((key) => this.routingService.hasPage(key, PageType.Home))
      .map((key) => this.toHomeDestination(key, location));
  }

  private toHomeDestination(key: string, location: PageLocation): BookmarkDestination {
    const title = this.routingService.getPage(key).title;
    return {
      path: '/' + key,
      title,
      chapterNumeral: NO_CHAPTER,
      page: '',
      accessibleName: title,
      isIndex: location === INDEX_LOCATION
    };
  }
}
