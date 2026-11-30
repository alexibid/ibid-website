import { readFileSync, readdirSync } from 'node:fs';
import { compile } from 'sass';
import type {} from 'vite';

export const FONT_EXPECTATIONS = {
  families: ['Newsreader', 'Noto Rashi Hebrew'],
  nativeStackLeaders: ['Avenir Next'],
  contentCharacters:
    'AZaz09 ¡¿ª º«»®°·×ÀÁÄÉÍÖÜßàáâãäçèéêíîñóôõöùúûüœ–—’“”„•\u202f‹›€²',
  acceptedGaps: [{ family: 'Noto Rashi Hebrew', character: '²' }],
  charactersOutsideLatin: ['Ā', 'α', 'д', 'א', 'Ạ'],
  fallbackDescriptors: ['size-adjust', 'ascent-override', 'descent-override', 'line-gap-override'],
  immutableCaching: 'public, max-age=31536000, immutable',
  fontOrigin: /fonts\.(googleapis|gstatic)\.com/,
  maximumPreconnects: 3
} as const;

export const BUILD_FIXTURES = {
  firstViewMeasurements: [
    { viewport: { name: 'mobile' }, fonts: ['/fonts/shared-v1.woff2', '/fonts/phone-v1.woff2'] },
    { viewport: { name: 'desktop' }, fonts: ['/fonts/shared-v1.woff2', '/fonts/wide-v1.woff2'] }
  ],
  expectedFontPreloads: [
    { href: '/fonts/phone-v1.woff2', media: '(max-width: 767.98px)', crossorigin: true },
    { href: '/fonts/shared-v1.woff2', media: '', crossorigin: true },
    { href: '/fonts/wide-v1.woff2', media: '(min-width: 768px)', crossorigin: true }
  ],
  pageStylesheets: [{ bundle: 'layout', path: 'layout-0a1b2c3d.css', media: '' }],
  fontFaceBundle: '@font-face{font-family:Probe;src:url(/fonts/shared-v1.woff2)}.unused{color:red}'
};

const PROJECT = 'apps/ibid-website';

export interface FontFace {
  readonly family: string;
  readonly style: string;
  readonly weight: string;
  readonly descriptors: ReadonlyMap<string, string>;
}

export interface ShippedWebFont extends FontFace {
  readonly url: string;
  readonly path: string;
}

function unquote(value: string): string {
  return value.replace(/^['"]|['"]$/g, '');
}

function compileSiteStyles(): string {
  return compile(`${PROJECT}/src/styles.scss`, { loadPaths: [`${PROJECT}/src`] }).css;
}

function fontFacesOf(css: string): readonly FontFace[] {
  return [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, body]) => {
    const descriptors = new Map(
      body.split(';').filter(line => line.includes(':')).map(line => {
        const separator = line.indexOf(':');
        return [line.slice(0, separator).trim(), line.slice(separator + 1).trim()] as const;
      })
    );
    const read = (name: string): string => unquote(descriptors.get(name) ?? '');
    return { family: read('font-family'), style: read('font-style'), weight: read('font-weight'), descriptors };
  });
}

function shippedWebFonts(css: string): readonly ShippedWebFont[] {
  return fontFacesOf(css).flatMap(face => {
    const url = /url\(["']?([^"')]+)/.exec(face.descriptors.get('src') ?? '')?.[1];
    return url ? [{ ...face, url, path: `${PROJECT}/public${url}` }] : [];
  });
}

function fontStacksOf(css: string): readonly (readonly string[])[] {
  return [...css.matchAll(/--font-[\w-]+:\s*([^;]+);/g)].map(([, stack]) =>
    stack.split(',').map(name => unquote(name.trim()))
  );
}

function readSiteSources(): string {
  const root = `${PROJECT}/src`;
  return readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter(file => /\.(html|scss|ts)$/.test(file) && !/(\.spec|\.mock)\.ts$|^mocks\//.test(file))
    .map(file => readFileSync(`${root}/${file}`, 'utf8'))
    .join('\n');
}

function readIndexPage(): string {
  return readFileSync(`${PROJECT}/src/index.html`, 'utf8');
}

interface HostingHeaderRule {
  readonly regex?: string;
  readonly headers: readonly { readonly key: string; readonly value: string }[];
}

interface HostingSite {
  readonly target: string;
  readonly headers?: readonly HostingHeaderRule[];
}

function cacheControlFor(url: string): readonly string[] {
  const config: { readonly hosting: readonly HostingSite[] } = JSON.parse(readFileSync('firebase.json', 'utf8'));
  const site = config.hosting.find(candidate => candidate.target === 'ibid-website');
  return (site?.headers ?? [])
    .filter(rule => rule.regex !== undefined && new RegExp(rule.regex).test(url))
    .flatMap(rule => rule.headers)
    .filter(header => header.key === 'Cache-Control')
    .map(header => header.value);
}

export const SITE_FILES = {
  compiledStyles: compileSiteStyles,
  sources: readSiteSources,
  indexPage: readIndexPage,
  cacheControlFor
};

export const STYLE_READERS = { faces: fontFacesOf, webFonts: shippedWebFonts, stacks: fontStacksOf };
