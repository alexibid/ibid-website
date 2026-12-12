import { Injectable, inject } from '@angular/core';
import { CONTENT_READ_REPOSITORY } from '../../infrastructure/tokens/content-repository.token';
import { RoutingService } from '../../infrastructure/services/routing.service';
import { BookService } from './book.service';
import type { BookPaginationDeps } from './chapter-page-counts';
import { ChapterPageCountsState } from './chapter-page-counts.state';
import { BOOK_MEASURER, BROWSER_ENVIRONMENT } from '../tokens/browser.tokens';
import { ViewportState } from './viewport.state';

@Injectable({
  providedIn: 'root'
})
export class PaginationDepsBuilder {
  private readonly bookService = inject(BookService);
  private readonly routingService = inject(RoutingService);
  private readonly contentRepo = inject(CONTENT_READ_REPOSITORY);
  private readonly viewport = inject(ViewportState);
  private readonly counts = inject(ChapterPageCountsState);
  private readonly measurer = inject(BOOK_MEASURER);
  private readonly environment = inject(BROWSER_ENVIRONMENT);

  public build(): BookPaginationDeps {
    return {
      bookService: this.bookService,
      routingService: this.routingService,
      contentRepo: this.contentRepo,
      counts: this.counts,
      isDesktop: this.viewport.isDesktop(),
      measurer: this.measurer,
      environment: this.environment
    };
  }
}
