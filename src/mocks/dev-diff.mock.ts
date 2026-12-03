import { resolve } from 'node:path';
import { vi } from 'vitest';

export interface AcceptedDifferenceEntry {
  readonly id: string;
  readonly difference: string;
  readonly reason: string;
}

export interface PageSnapshot {
  readonly route: string;
  readonly html: string;
}

export interface CompareOutputsResult {
  readonly pageCount: number;
  readonly differences: readonly string[];
  readonly triggeredIds: readonly string[];
}

export interface DevDiffTool {
  readonly parseAcceptedDifferences: (readmeMarkdown: string) => readonly AcceptedDifferenceEntry[];
  readonly comparePage: (input: {
    readonly route: string;
    readonly devHtml: string;
    readonly buildHtml: string;
    readonly acceptedIds?: readonly string[];
  }) => {
    readonly route: string;
    readonly differences: readonly string[];
    readonly triggeredIds: readonly string[];
  };
  readonly compareOutputs: (input: {
    readonly devPages: readonly PageSnapshot[];
    readonly buildPages: readonly PageSnapshot[];
    readonly acceptedIds?: readonly string[];
  }) => CompareOutputsResult;
}

export interface BuiltPagesTool {
  readonly tagsOf: (html: string, name: string) => readonly string[];
  readonly attributeOf: (tag: string, name: string) => string;
}

export interface StaticHeadTools {
  readonly priorityImageClass: string;
  readonly media: { readonly mobile: string; readonly desktop: string };
  readonly manifestId: string;
  readonly priorityImagePathsOf: (
    html: string,
    paths: readonly (readonly number[])[],
    className: string
  ) => readonly (readonly number[])[];
  readonly lcpPreloadsOf: (
    html: string,
    paths: readonly (readonly number[])[],
    mobileMedia: string
  ) => readonly Record<string, string>[];
  readonly prioritizeImages: (html: string, paths: readonly (readonly number[])[]) => string;
  readonly lazyLoadOffscreenImages: (html: string, visiblePaths: readonly (readonly number[])[]) => string;
  readonly buildHeadMarkup: (head: {
    readonly criticalCss: string;
    readonly files: readonly unknown[];
    readonly fonts: readonly unknown[];
    readonly images: readonly Record<string, string>[];
  }) => string;
  readonly injectHead: (
    html: string,
    options: {
      readonly markup: string;
      readonly manifest: { readonly id: string; readonly content: { readonly desktopMedia: string; readonly bundles: Record<string, unknown> } };
    }
  ) => string;
}

const TOOL_PATH = resolve('apps/ibid-website/scripts/check-dev-diff.mjs');
const BUILT_PAGES_PATH = resolve('apps/ibid-website/scripts/built-pages.mjs');
const HTML_PATHS_PATH = resolve('tools/static-css/html-paths.mjs');
const PAGE_HEAD_PATH = resolve('tools/static-css/page-head.mjs');
const STATIC_CSS_CONFIG_PATH = resolve('tools/projects/ibid-website/static-css/static-css.config.mjs');

const ACCEPTED_ROWS = [
  ['DEV-DIFF-01', 'Head image preloads and build-time image hints', 'Development omits build-time fold-measurement hints.'],
  ['DEV-DIFF-02', 'Critical CSS, font preloads, deferred stylesheets, and stylesheet manifest', 'Production inlines critical CSS; development injects styles.scss.'],
  ['DEV-DIFF-03', 'Route module preloads', 'Production injects modulepreload links; development serves unbundled modules.'],
  ['DEV-DIFF-04', 'Hashed asset and image filenames', 'Production appends 8-char content hashes; development serves unhashed filenames.'],
  ['DEV-DIFF-05', 'Optimization, minification, and dev-server scripts/attributes', 'Production minifies static HTML; development includes Vite and dev attributes.'],
  ['DEV-DIFF-06', 'Admin routes and editor styles', 'Development includes /admin routes and quill.snow.css; production excludes them.'],
  ['DEV-DIFF-07', 'Content source', 'Development uses ApiContentRepository; production uses static HTML.'],
  ['DEV-DIFF-08', 'Service worker', 'Production registers service-worker.js; development does not.'],
  ['DEV-DIFF-09', 'Post-build crawler and localized root files', 'Build generates sitemap, llms.txt, and localized root redirect.'],
  ['DEV-DIFF-10', 'Anti-spam config', 'Development omits live reCAPTCHA script; production includes it.']
] as const;

const VALID_README = [
  '# ibid-website',
  '',
  '## Development vs. published site',
  '',
  '| ID | Difference | Reason |',
  '| :--- | :--- | :--- |',
  ...ACCEPTED_ROWS.map(([id, difference, reason]) => `| \`${id}\` | ${difference} | ${reason} |`)
].join('\n');

function buildPicture(options: {
  readonly imageSuffix: string;
  readonly srcset?: string;
  readonly sizes?: string;
  readonly width?: string;
  readonly height?: string;
  readonly previewStyle?: string;
  readonly extraImgAttrs?: string;
}): string {
  const srcset = options.srcset ??
    `/images/cover${options.imageSuffix}.webp 1x, /images/cover-1-75x${options.imageSuffix}.webp 1.75x, /images/cover-2x${options.imageSuffix}.webp 2x, /images/cover-3x${options.imageSuffix}.webp 3x`;
  const sizes = options.sizes ?? '(min-width: 768px) 50vw, 100vw';
  const width = options.width ?? '1131';
  const height = options.height ?? '2208';
  const style = options.previewStyle ?? 'background-image: url(/images/preview.webp);';
  const extra = options.extraImgAttrs ? ` ${options.extraImgAttrs}` : '';
  return [
    '<picture>',
    `<source media="(min-width: 768px)" type="image/webp" srcset="${srcset}" sizes="${sizes}" width="${width}" height="${height}">`,
    `<img src="/images/cover${options.imageSuffix}.webp" srcset="${srcset}" sizes="${sizes}" alt="Book cover" width="${width}" height="${height}" style="${style}"${extra}>`,
    '</picture>'
  ].join('');
}

const CLEAN_DEV_HOME = [
  '<html lang="pt">',
  '<head>',
  '<link rel="stylesheet" href="quill.snow.css">',
  '<script src="/@vite/client"></script>',
  '<script id="ng-state" type="application/json">{}</script>',
  '</head>',
  '<body ng-version="21.0.0">',
  buildPicture({ imageSuffix: '' }),
  '</body>',
  '</html>'
].join('');

const CLEAN_BUILD_HOME = [
  '<html lang="pt">',
  '<head>',
  '<link rel="preload" as="image" imagesrcset="/images/cover-a1b2c3d4.webp 1x" fetchpriority="high">',
  '<style>body{margin:0}</style>',
  '<link rel="modulepreload" href="chunk-abc.js">',
  '<script src="main-a1b2c3d4.js"></script>',
  '<script>navigator.serviceWorker.register("/service-worker.js")</script>',
  '<script src="https://www.google.com/recaptcha/api.js"></script>',
  '</head>',
  '<body>',
  buildPicture({ imageSuffix: '-a1b2c3d4', extraImgAttrs: 'fetchpriority="high" decoding="sync"' }),
  '</body>',
  '</html>'
].join('');

export async function loadDevDiffTool(): Promise<DevDiffTool> {
  return vi.importActual<DevDiffTool>(TOOL_PATH);
}

export async function loadBuiltPagesTool(): Promise<BuiltPagesTool> {
  return vi.importActual<BuiltPagesTool>(BUILT_PAGES_PATH);
}

export async function loadStaticHeadTools(): Promise<StaticHeadTools> {
  const [htmlPaths, pageHead, configModule] = await Promise.all([
    vi.importActual<Pick<StaticHeadTools, 'priorityImagePathsOf' | 'lcpPreloadsOf' | 'prioritizeImages' | 'lazyLoadOffscreenImages'>>(HTML_PATHS_PATH),
    vi.importActual<Pick<StaticHeadTools, 'buildHeadMarkup' | 'injectHead'>>(PAGE_HEAD_PATH),
    vi.importActual<{ readonly default: Pick<StaticHeadTools, 'priorityImageClass' | 'media' | 'manifestId'> }>(STATIC_CSS_CONFIG_PATH)
  ]);
  return {
    priorityImageClass: configModule.default.priorityImageClass,
    media: configModule.default.media,
    manifestId: configModule.default.manifestId,
    priorityImagePathsOf: htmlPaths.priorityImagePathsOf,
    lcpPreloadsOf: htmlPaths.lcpPreloadsOf,
    prioritizeImages: htmlPaths.prioritizeImages,
    lazyLoadOffscreenImages: htmlPaths.lazyLoadOffscreenImages,
    buildHeadMarkup: pageHead.buildHeadMarkup,
    injectHead: pageHead.injectHead
  };
}

const RAW_FEATURE_PAIR_HTML =
  '<img class="cms-image img-feature img-feature--desktop" src="/images/cover-1x.webp" srcset="/images/cover-1x.webp 1x, /images/cover-1-75x.webp 1.75x, /images/cover-2x.webp 2x, /images/cover-3x.webp 3x" sizes="(min-width: 768px) 50vw, 100vw" alt="" width="720" height="1102" data-preview="data:image/webp;base64,V0lERQ==">' +
  '<img class="cms-image img-feature img-feature--mobile" src="/images/cover-mobile-1x.webp" srcset="/images/cover-mobile-1x.webp 1x, /images/cover-mobile-1-75x.webp 1.75x, /images/cover-mobile-2x.webp 2x, /images/cover-mobile-3x.webp 3x" sizes="(min-width: 768px) 50vw, 100vw" alt="Book cover" width="372" height="726" data-preview="data:image/webp;base64,UEhPTkU=">';

export const DEV_DIFF_FIXTURES = {
  validReadme: VALID_README,
  rawFeaturePairHtml: RAW_FEATURE_PAIR_HTML,
  expectedRuleIds: ACCEPTED_ROWS.map(([id]) => id),
  missingSectionReadme: '# ibid-website\n\nNo table here.\n',
  missingRuleReadme: VALID_README.replace(/\| `DEV-DIFF-10`.*\n?/, ''),
  duplicateRuleReadme: `${VALID_README}\n| \`DEV-DIFF-01\` | Duplicate | Duplicate reason |`,
  cleanDevPages: [
    { route: '/pt', html: CLEAN_DEV_HOME },
    { route: '/admin', html: '<html><body><h1>Admin</h1></body></html>' }
  ] as readonly PageSnapshot[],
  cleanBuildPages: [
    { route: '/', html: '<html><head><meta http-equiv="refresh" content="0;url=/pt"></head></html>' },
    { route: '/pt', html: CLEAN_BUILD_HOME }
  ] as readonly PageSnapshot[],
  mismatchedSrcsetDevPages: [
    {
      route: '/pt',
      html: CLEAN_DEV_HOME.replace(
        buildPicture({ imageSuffix: '' }),
        buildPicture({ imageSuffix: '', srcset: '/images/cover.webp 1x, /images/cover-2x.webp 2x' })
      )
    },
    { route: '/admin', html: '<html><body><h1>Admin</h1></body></html>' }
  ] as readonly PageSnapshot[],
  mismatchedPreviewDevPages: [
    {
      route: '/pt',
      html: CLEAN_DEV_HOME.replace(
        'background-image: url(/images/preview.webp);',
        'background-image: url(/images/different-preview.webp);'
      )
    },
    { route: '/admin', html: '<html><body><h1>Admin</h1></body></html>' }
  ] as readonly PageSnapshot[],
  unacceptedDomDevPages: [
    { route: '/pt', html: CLEAN_DEV_HOME.replace('</body>', '<p>Dev only banner</p></body>') },
    { route: '/admin', html: '<html><body><h1>Admin</h1></body></html>' }
  ] as readonly PageSnapshot[]
} as const;
