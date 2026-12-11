import { Injectable, inject } from '@angular/core';
import { CONTENT_READ_REPOSITORY } from '../../infrastructure/tokens/content-repository.token';
import { RoutingService } from '../../infrastructure/services/routing.service';
import { BookService } from './book.service';
import type { BookPaginationDeps } from './chapter-page-counts';
import { ChapterPageCountsState } from './chapter-page-counts.state';
import { StateService } from './state.service';

@Injectable({
  providedIn: 'root'
})
export class PaginationDepsBuilder {
  private readonly bookService = inject(BookService);
  private readonly routingService = inject(RoutingService);
  private readonly contentRepo = inject(CONTENT_READ_REPOSITORY);
  private readonly stateService = inject(StateService);
  private readonly counts = inject(ChapterPageCountsState);

  public build(): BookPaginationDeps {
    return {
      bookService: this.bookService,
      routingService: this.routingService,
      contentRepo: this.contentRepo,
      counts: this.counts,
      isDesktop: this.stateService.isDesktop()
    };
  }
}
