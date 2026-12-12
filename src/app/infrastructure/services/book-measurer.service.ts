import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import type {
  EstimateOptions, FeatureSides, LayoutMetrics, LineFontSpec
} from '../../domain/models/book-layout.model';
import type { BookMeasurerPort } from '../../domain/ports/book-measurer.port';
import {
  buildPaginationViewportKey, readFeatureSides, readLayoutMetrics
} from './book-layout-measure';
import { createTokenWidthReader, measureTextLines } from './text-lines';

@Injectable({ providedIn: 'root' })
export class BookMeasurerService implements BookMeasurerPort {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly readWidth = createTokenWidthReader();

  buildPaginationViewportKey(
    host: HTMLElement,
    context: { readonly isDesktop: boolean; readonly signature: string }
  ): string {
    this.requireBrowser();
    return buildPaginationViewportKey(host, context);
  }

  readLayoutMetrics(host: HTMLElement, options: EstimateOptions): LayoutMetrics {
    this.requireBrowser();
    return readLayoutMetrics(host, options);
  }

  readFeatureSides(host: HTMLElement): FeatureSides {
    this.requireBrowser();
    return readFeatureSides(host);
  }

  measureTextLines(source: Node | string, maxWidth: number, spec: LineFontSpec): number {
    this.requireBrowser();
    return measureTextLines(source, { maxWidth, spec, readWidth: this.readWidth });
  }

  private requireBrowser(): void {
    if (!this.isBrowser) throw new Error('BookMeasurerPort is only available in the browser');
  }
}
