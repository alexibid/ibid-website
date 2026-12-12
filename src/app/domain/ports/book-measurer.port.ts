import type {
  EstimateOptions, FeatureSides, LayoutMetrics, LineFontSpec
} from '../models/book-layout.model';

export interface BookMeasurerPort {
  buildPaginationViewportKey(
    host: HTMLElement,
    context: { readonly isDesktop: boolean; readonly signature: string }
  ): string;
  readLayoutMetrics(host: HTMLElement, options: EstimateOptions): LayoutMetrics;
  readFeatureSides(host: HTMLElement): FeatureSides;
  measureTextLines(source: Node | string, maxWidth: number, spec: LineFontSpec): number;
}

export type EstimateContext = EstimateOptions & { readonly measurer: BookMeasurerPort };
