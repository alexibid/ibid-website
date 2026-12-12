import { InjectionToken, inject } from '@angular/core';
import type { BookMeasurerPort } from '../../domain/ports/book-measurer.port';
import type { BrowserEnvironmentPort } from '../../domain/ports/browser-environment.port';
import { BookMeasurerService } from '../../infrastructure/services/book-measurer.service';
import { BrowserEnvironmentService } from '../../infrastructure/services/browser-environment.service';

export const BROWSER_ENVIRONMENT = new InjectionToken<BrowserEnvironmentPort>('BROWSER_ENVIRONMENT', {
  providedIn: 'root',
  factory: () => inject(BrowserEnvironmentService)
});

export const BOOK_MEASURER = new InjectionToken<BookMeasurerPort>('BOOK_MEASURER', {
  providedIn: 'root',
  factory: () => inject(BookMeasurerService)
});
