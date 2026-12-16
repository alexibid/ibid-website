export const HEADING_SCALE = { h1: 2, h2: 1.5, h3: 1.25 } as const;

export type LineFontSpec = { readonly size: number; readonly weight: number; readonly family: string; readonly serif: string };

export type ImageDimensions = { readonly width: number; readonly height: number };
export type EstimateOptions = { readonly isDesktop: boolean };
export type LayoutMetrics = {
  readonly columnWidth: number; readonly columnHeight: number;
  readonly viewportHeight: number; readonly rootFontSize: number; readonly lineHeight: number;
  readonly headingGap: number; readonly isDesktop: boolean; readonly bodyFont: LineFontSpec;
  readonly titleFontSpec: LineFontSpec; readonly titleFont: string; readonly serifFont: string;
};

export interface FeatureSides {
  readonly left: boolean;
  readonly right: boolean;
}
