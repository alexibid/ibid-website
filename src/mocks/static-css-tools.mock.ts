import { resolve } from 'node:path';
import type {} from 'vite';
import { vi } from 'vitest';

interface FontPreload { readonly path: string; readonly media: string; }
interface ImagePreload {
  readonly href?: string;
  readonly srcset?: string;
  readonly sizes?: string;
  readonly type?: string;
  readonly media?: string;
}
interface CssBundle { readonly units: readonly unknown[]; }
interface ViewportFonts { readonly viewport: { readonly name: string }; readonly fonts: readonly string[]; }
interface BreakpointMedia { readonly mobile: string; readonly desktop: string; }

export interface PageSizes {
  readonly file: string;
  readonly foldBrotli: number;
  readonly trailingBrotli: number;
  readonly cssMobile: number;
  readonly cssDesktop: number;
  readonly criticalPath: number;
}

interface StaticCssConfig {
  readonly default: {
    readonly media: BreakpointMedia;
    readonly budgets: Readonly<Record<string, number>>;
  };
}

interface CssUnitsTool {
  readonly parseBundle: (name: string, css: string, desktopMedia: string) => CssBundle;
  readonly serializeUnits: (bundle: CssBundle, keepIds: ReadonlySet<string>) => string;
}

interface CriticalSelectionTool {
  readonly criticalIdsOf: (units: readonly unknown[], results: readonly unknown[]) => ReadonlySet<string>;
  readonly fontPreloadsOf: (results: readonly ViewportFonts[], media: BreakpointMedia) => readonly FontPreload[];
}

interface PageHeadTool {
  readonly buildHeadMarkup: (head: {
    readonly criticalCss: string;
    readonly files: readonly (FontPreload & { readonly bundle: string })[];
    readonly fonts: readonly FontPreload[];
    readonly images: readonly ImagePreload[];
  }) => string;
}

interface HtmlPathsTool {
  readonly lcpPreloadsOf: (
    html: string,
    paths: readonly (readonly number[])[],
    mobileMedia: string
  ) => readonly ImagePreload[];
}

interface SizeBudgetsTool {
  readonly failuresOf: (result: PageSizes, budgets: Readonly<Record<string, number>>) => readonly string[];
}

export interface SiteStaticCssTools extends PageHeadTool {
  readonly lcpPreloadsOf: (html: string, paths: readonly (readonly number[])[]) => readonly ImagePreload[];
  readonly parseBundle: (name: string, css: string) => CssBundle;
  readonly serializeUnits: CssUnitsTool['serializeUnits'];
  readonly criticalIdsOf: CriticalSelectionTool['criticalIdsOf'];
  readonly fontPreloadsOf: (results: readonly ViewportFonts[]) => readonly FontPreload[];
}

export interface SiteSizeBudgets {
  readonly LIMITS: Readonly<Record<string, number>>;
  readonly failuresOf: (result: PageSizes) => readonly string[];
}

const SITE_STATIC_CSS_CONFIG = 'tools/projects/ibid-website/static-css/static-css.config.mjs';

function loadTool<Tool>(name: string): Promise<Tool> {
  return vi.importActual<Tool>(resolve('tools/static-css', `${name}.mjs`));
}

async function loadSiteConfig(): Promise<StaticCssConfig['default']> {
  const config = await vi.importActual<StaticCssConfig>(resolve(SITE_STATIC_CSS_CONFIG));
  return config.default;
}

export async function loadStaticCssTools(): Promise<SiteStaticCssTools> {
  const { media } = await loadSiteConfig();
  const { parseBundle, serializeUnits } = await loadTool<CssUnitsTool>('css-units');
  const { criticalIdsOf, fontPreloadsOf } = await loadTool<CriticalSelectionTool>('critical-selection');
  const { buildHeadMarkup } = await loadTool<PageHeadTool>('page-head');
  const { lcpPreloadsOf } = await loadTool<HtmlPathsTool>('html-paths');
  return {
    lcpPreloadsOf: (html, paths) => lcpPreloadsOf(html, paths, media.mobile),
    parseBundle: (name, css) => parseBundle(name, css, media.desktop),
    serializeUnits,
    criticalIdsOf,
    fontPreloadsOf: (results) => fontPreloadsOf(results, media),
    buildHeadMarkup
  };
}

export async function loadSizeBudgets(): Promise<SiteSizeBudgets> {
  const { budgets } = await loadSiteConfig();
  const { failuresOf } = await loadTool<SizeBudgetsTool>('size-budgets');
  return { LIMITS: budgets, failuresOf: (result) => failuresOf(result, budgets) };
}
