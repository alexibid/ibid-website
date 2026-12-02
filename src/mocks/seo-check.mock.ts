import { execFile } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import type {} from 'vite';
import { vi } from 'vitest';
import { SITE_ORIGIN } from '../app/domain/constants/site';
import { pageAlternatesOf } from '../app/domain/utils/page-alternates.utils';
import { buildSitemap, sitemapEntriesOf } from '../app/domain/utils/crawler-files.utils';

export interface MockBuiltPage {
  readonly route: string;
  readonly title: string;
  readonly description: string;
  readonly canonical: string;
  readonly alternates: readonly (readonly [language: string, route: string])[];
  readonly headings: number;
  readonly image: string;
}

export interface SeoReport {
  readonly pageCount: number;
  readonly errors: readonly string[];
}

interface SeoCheckTool {
  readonly seoReportOf: (browserDirectory: string) => Promise<SeoReport>;
}

interface LlmsTool {
  readonly writeLlms: (browserDirectory: string) => Promise<void>;
}

const SCRIPTS = 'apps/ibid-website/scripts';
const SHARE_IMAGES = 'apps/ibid-website/src/mocks/content/public/images';
const LANGUAGES = ['pt', 'en', 'es', 'fr', 'de'] as const;
const createdDirectories: string[] = [];

function homeOf(language: string): MockBuiltPage {
  return {
    route: `/${language}`,
    title: `Fake ${language} home`,
    description: `Fake ${language} summary`,
    canonical: `/${language}`,
    alternates: pageAlternatesOf(
      LANGUAGES.map((code) => ({ hreflang: code, href: `${SITE_ORIGIN}/${code}` }))
    ).map((alternate) => [alternate.hreflang, alternate.href.slice(SITE_ORIGIN.length)] as const),
    headings: 1,
    image: `/images/share-${language}.jpg`
  };
}

const CLEAN_PAGES: readonly MockBuiltPage[] = LANGUAGES.map(homeOf);

function withPage(route: string, changes: Partial<MockBuiltPage>): readonly MockBuiltPage[] {
  return CLEAN_PAGES.map((page) => (page.route === route ? { ...page, ...changes } : page));
}

function htmlOf(page: MockBuiltPage): string {
  const alternates = page.alternates.map(
    ([language, route]) => `<link rel="alternate" href="${SITE_ORIGIN}${route}" hreflang="${language}">`
  );
  const head = [
    `<title>${page.title}</title>`,
    `<meta name="description" content="${page.description}">`,
    page.image ? `<meta property="og:image" content="${SITE_ORIGIN}${page.image}">` : '',
    `<link rel="canonical" href="${SITE_ORIGIN}${page.canonical}">`,
    ...alternates
  ];
  return `<html><head>${head.join('')}</head><body>${'<h1>Fake</h1>'.repeat(page.headings)}</body></html>`;
}

async function writeAt(path: string, content: string | Uint8Array): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, content);
}

function jpegOf(width: number, height: number): Uint8Array {
  const frame = [0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08];
  const size = [height >> 8, height & 0xff, width >> 8, width & 0xff];
  return Uint8Array.from([...frame, ...size, 0x03, 0x00, 0x00]);
}

async function writeBuild(pages: readonly MockBuiltPage[]): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'website-seo-'));
  createdDirectories.push(root);
  const browser = join(root, 'browser');
  const built = pages.map((page) => ({ route: page.route, html: htmlOf(page) }));
  const routes = Object.fromEntries(['/', ...pages.map((page) => page.route)].map((route) => [route, {}]));
  await Promise.all(built.map((page) => writeAt(join(browser, page.route, 'index.html'), page.html)));
  await writeAt(join(browser, 'index.html'), '<html></html>');
  await writeAt(join(root, 'prerendered-routes.json'), JSON.stringify({ routes }));
  await writeAt(join(browser, 'sitemap.xml'), buildSitemap(sitemapEntriesOf(built)));
  await mkdir(join(browser, 'images'), { recursive: true });
  await Promise.all(
    LANGUAGES.map((code) => `share-${code}.jpg`).map((name) =>
      copyFile(resolve(SHARE_IMAGES, name), join(browser, 'images', name))
    )
  );
  await writeAt(join(browser, 'images', 'small.jpg'), jpegOf(800, 600));
  return browser;
}

function exitCodeOf(browserDirectory: string): Promise<number> {
  return new Promise((done) => {
    execFile('node', [resolve(SCRIPTS, 'check-seo.mjs'), browserDirectory], (error) =>
      done(error ? Number(error.code) : 0)
    );
  });
}

async function reportOf(browserDirectory: string): Promise<SeoReport> {
  const tool = await vi.importActual<SeoCheckTool>(resolve(SCRIPTS, 'check-seo.mjs'));
  return tool.seoReportOf(browserDirectory);
}

async function llmsOf(browserDirectory: string): Promise<string> {
  const tool = await vi.importActual<LlmsTool>(resolve(SCRIPTS, 'build-llms.mjs'));
  await tool.writeLlms(browserDirectory);
  return readFile(join(browserDirectory, 'llms.txt'), 'utf8');
}

export const SEO_BUILD = {
  write: writeBuild,
  exitCodeOf,
  reportOf,
  llmsOf,
  remove: async (): Promise<void> => {
    await Promise.all(createdDirectories.splice(0).map((path) => rm(path, { recursive: true, force: true })));
  }
};

export const SEO_PAGES = {
  clean: CLEAN_PAGES,
  oneBroken: withPage('/en', { description: '' }),
  broken: [
    { defect: '/pt: title is the same on 2 pages', pages: withPage('/en', { title: 'Fake pt home' }) },
    { defect: '/en: description is missing', pages: withPage('/en', { description: '' }) },
    { defect: '/en: canonical does not match', pages: withPage('/en', { canonical: '/other' }) },
    { defect: '/pt: alternates are not reciprocal', pages: withPage('/en', { alternates: [['en', '/en']] }) },
    {
      defect: '/en: an alternate address is listed twice',
      pages: withPage('/en', { alternates: [['en', '/en'], ['pt', '/en']] })
    },
    { defect: '/en: expected one main heading, found 2', pages: withPage('/en', { headings: 2 }) },
    { defect: '/en: share image is missing', pages: withPage('/en', { image: '' }) },
    {
      defect: '/en: share image /images/absent.jpg does not exist',
      pages: withPage('/en', { image: '/images/absent.jpg' })
    },
    { defect: '/en: share image is 800x600, not 1200x630', pages: withPage('/en', { image: '/images/small.jpg' }) }
  ],
  englishLlmsLine: `- [Fake en home](${SITE_ORIGIN}/en): Fake en summary`,
  llmsSections: ['## de', '## en', '## es', '## fr', '## pt']
} as const;
