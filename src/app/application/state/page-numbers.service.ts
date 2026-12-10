import { Injectable, inject } from '@angular/core';
import { formatStartingPage } from '../../domain/utils/page-number.utils';
import { BookService } from './book.service';

@Injectable({ providedIn: 'root' })
export class PageNumbersService {
  private readonly bookService = inject(BookService);

  public labelOf(slug: string): string {
    return formatStartingPage(this.bookService.getStartingPage(slug));
  }
}
