import { DOCUMENT } from '@angular/common';
import { Component, PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { CONTENT_READ_REPOSITORY } from '../tokens/content-repository.token';
import { I18nService } from './i18n.service';
import { MetaService } from './meta.service';
import { RoutingService } from './routing.service';
import { SITE_ORIGIN } from '../../domain/constants/site';
import {
  ALL_SUPPORTED_LANGUAGE_CODES,
  createMockContentReadRepository
} from '../../../mocks/i18n.mock';
import { SHARE_PAGE_FIXTURES } from '../../../mocks/share-page.mock';

@Component({
  selector: 'website-meta-route-stub',
  standalone: true,
  template: ''
})
class MetaRouteStubComponent {}

const FAKE_DESCRIPTIONS = {
  pt: 'Fake pt summary',
  en: 'Fake en summary',
  es: 'Fake es summary',
  fr: 'Fake fr summary',
  de: 'Fake de summary'
} as const;

const DESCRIBED_ROUTES = Object.entries(FAKE_DESCRIPTIONS).map(([lang, seoDescription]) => ({
  path: `${lang}/described`,
  component: MetaRouteStubComponent,
  data: { title: 'Described', lang, metadata: { location: 'index', seoDescription: `  ${seoDescription} ` } }
}));

function readDescription(doc: Document): string | null {
  return doc.querySelector('meta[name="description"]')?.getAttribute('content') ?? null;
}

describe('MetaService', () => {
  let router: Router;
  let metaService: MetaService;
  let i18nService: I18nService;
  let routingService: RoutingService;
  let doc: Document;
  let originalHtmlLang = '';

  beforeEach(async () => {
    originalHtmlLang = document.documentElement.lang;

    TestBed.configureTestingModule({
      providers: [
        { provide: PLATFORM_ID, useValue: 'browser' },
        { provide: CONTENT_READ_REPOSITORY, useValue: createMockContentReadRepository() },
        provideRouter([
          { path: 'pt/prefacio', component: MetaRouteStubComponent, data: { title: 'Prefácio', lang: 'pt', location: 'preface' } },
          { path: 'en/preface', component: MetaRouteStubComponent, data: { title: 'Preface', lang: 'en', location: 'preface' } },
          { path: 'es/prefacio', component: MetaRouteStubComponent, data: { title: 'Prefacio', lang: 'es', location: 'preface' } },
          { path: 'fr/preface', component: MetaRouteStubComponent, data: { title: 'Préface', lang: 'fr', location: 'preface' } },
          { path: 'de/vorwort', component: MetaRouteStubComponent, data: { title: 'Vorwort', lang: 'de', location: 'preface' } },
          ...DESCRIBED_ROUTES,
          { path: 'not-found', component: MetaRouteStubComponent }
        ])
      ]
    });

    router = TestBed.inject(Router);
    metaService = TestBed.inject(MetaService);
    i18nService = TestBed.inject(I18nService);
    routingService = TestBed.inject(RoutingService);
    doc = TestBed.inject(DOCUMENT);

    await routingService.loadRoutes();
    metaService.init();
  });

  afterEach(() => {
    doc.querySelectorAll('link[rel="alternate"], meta[name="description"]').forEach((node) => node.remove());
    document.documentElement.lang = originalHtmlLang;
    document.cookie = 'ibid-lang=; path=/; max-age=0';
    window.history.replaceState(null, '', '/');
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('should update HTML lang attribute and i18n language for de and fr routes', async () => {
    await router.navigateByUrl('/de/vorwort');
    expect(i18nService.currentLangCode()).toBe('de');
    expect(doc.documentElement.lang).toBe('de');

    await router.navigateByUrl('/fr/preface');
    expect(i18nService.currentLangCode()).toBe('fr');
    expect(doc.documentElement.lang).toBe('fr');
  });

  it('should point the canonical and alternate links at the public site origin', async () => {
    await router.navigateByUrl('/fr/preface');

    const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href');
    const alternates = Array.from(doc.querySelectorAll('link[rel="alternate"]'));

    expect(canonical).toBe(`${SITE_ORIGIN}/fr/preface`);
    expect(alternates.every((node) => node.getAttribute('href')?.startsWith(`${SITE_ORIGIN}/`))).toBe(true);
  });

  it('should handle routes without language metadata without throwing or clearing valid HTML lang', async () => {
    await router.navigateByUrl('/fr/preface');
    expect(doc.documentElement.lang).toBe('fr');

    await router.navigateByUrl('/not-found');
    expect(ALL_SUPPORTED_LANGUAGE_CODES).toContain(doc.documentElement.lang);
  });

  it('should emit the trimmed seoDescription as meta description in every language and drop it when empty', async () => {
    for (const [lang, description] of Object.entries(FAKE_DESCRIPTIONS)) {
      await router.navigateByUrl(`/${lang}/described`);
      expect(readDescription(doc)).toBe(description);
    }

    await router.navigateByUrl('/pt/prefacio');
    expect(readDescription(doc)).toBeNull();
  });
});

function contentsOf(doc: Document, selector: string): readonly (string | null)[] {
  return Array.from(doc.head.querySelectorAll(selector), (node) => node.getAttribute('content'));
}

function hrefsOf(doc: Document, selector: string): readonly (string | null)[] {
  return Array.from(doc.head.querySelectorAll(selector), (node) => node.getAttribute('href'));
}

describe('MetaService on published pages', () => {
  const fixtures = SHARE_PAGE_FIXTURES;
  let router: Router;
  let doc: Document;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: PLATFORM_ID, useValue: 'browser' },
        { provide: CONTENT_READ_REPOSITORY, useValue: fixtures.createRepository() },
        provideRouter(fixtures.routesFor(MetaRouteStubComponent))
      ]
    });
    router = TestBed.inject(Router);
    doc = TestBed.inject(DOCUMENT);
    await TestBed.inject(RoutingService).loadRoutes();
    TestBed.inject(MetaService).init();
  });

  afterEach(() => {
    doc.head.querySelectorAll(fixtures.headTags).forEach((node) => node.remove());
    doc.documentElement.lang = '';
    document.cookie = 'ibid-lang=; path=/; max-age=0';
    window.history.replaceState(null, '', '/');
    TestBed.resetTestingModule();
  });

  it('should keep one canonical and one alternate per language with x-default at the site root', async () => {
    await router.navigateByUrl('/en');
    await router.navigateByUrl('/de');

    const alternates = Array.from(doc.head.querySelectorAll('link[rel="alternate"]'), (node) =>
      node.getAttribute('hreflang')
    );
    expect(hrefsOf(doc, 'link[rel="canonical"]')).toEqual([`${SITE_ORIGIN}/de`]);
    expect([...alternates].sort()).toEqual([...ALL_SUPPORTED_LANGUAGE_CODES, 'x-default'].sort());
    expect(hrefsOf(doc, 'link[hreflang="x-default"]')).toEqual([`${SITE_ORIGIN}/`]);
  });

  it('should describe each page once with Open Graph, Twitter and the share image of its language', async () => {
    for (const expected of fixtures.sharedPages) {
      await router.navigateByUrl(expected.path);

      expect(contentsOf(doc, 'meta[property="og:title"]')).toEqual([expected.title]);
      expect(contentsOf(doc, 'meta[name="twitter:title"]')).toEqual([expected.title]);
      expect(contentsOf(doc, 'meta[property="og:description"]')).toEqual([expected.description]);
      expect(contentsOf(doc, 'meta[name="twitter:description"]')).toEqual([expected.description]);
      expect(contentsOf(doc, 'meta[property="og:url"]')).toEqual([`${SITE_ORIGIN}${expected.path}`]);
      expect(contentsOf(doc, 'meta[property="og:image"]')).toEqual([`${SITE_ORIGIN}${expected.image}`]);
      expect(contentsOf(doc, 'meta[name="twitter:image"]')).toEqual([`${SITE_ORIGIN}${expected.image}`]);
      expect(contentsOf(doc, 'meta[name="twitter:card"]')).toEqual(['summary_large_image']);
      expect(contentsOf(doc, 'meta[property="og:locale"]')).toEqual([expected.locale]);
      expect(contentsOf(doc, 'meta[property="og:locale:alternate"]')).toHaveLength(4);
    }
  });

  it('should carry the Person block with the public profiles on every page', async () => {
    const personBlocks = (): readonly unknown[] =>
      Array.from(doc.head.querySelectorAll('script[type="application/ld+json"]'), (node) =>
        JSON.parse(node.textContent ?? '')['@graph'].slice(0, 1)
      ).flat();

    for (const lang of ALL_SUPPORTED_LANGUAGE_CODES) {
      await router.navigateByUrl(`/${lang}`);
      expect(personBlocks()).toEqual([expect.objectContaining(fixtures.person)]);
    }
    await router.navigateByUrl('/en/preface');
    expect(personBlocks()).toEqual([expect.objectContaining(fixtures.person)]);
  });

  it('should give a product page its own share image and a recorded alt text in the language of the page', async () => {
    const { productPage, unmappedPage } = fixtures;

    await router.navigateByUrl(productPage.path);
    expect(contentsOf(doc, 'meta[property="og:image"]')).toEqual([`${SITE_ORIGIN}${productPage.image}`]);
    expect(contentsOf(doc, 'meta[name="twitter:image"]')).toEqual([`${SITE_ORIGIN}${productPage.image}`]);
    expect(contentsOf(doc, 'meta[property="og:image:alt"]')).toEqual([productPage.alt]);
    expect(contentsOf(doc, 'meta[name="twitter:image:alt"]')).toEqual([productPage.alt]);

    await router.navigateByUrl(unmappedPage.path);
    expect(contentsOf(doc, 'meta[property="og:image"]')).toEqual([`${SITE_ORIGIN}${unmappedPage.image}`]);
    expect(contentsOf(doc, 'meta[property="og:image:alt"]')).toEqual([unmappedPage.alt]);
  });

  it('should keep the not-found page out of the index and give it no address, then restore both on the next page', async () => {
    const { notFoundPage, unmappedPage } = fixtures;

    await router.navigateByUrl(notFoundPage.path);

    expect(doc.title).toBe(notFoundPage.documentTitle);
    expect(contentsOf(doc, 'meta[name="robots"]')).toEqual(['noindex']);
    expect(hrefsOf(doc, 'link[rel="canonical"], link[rel="alternate"]')).toEqual([]);
    expect(contentsOf(doc, 'meta[property="og:title"], script[type="application/ld+json"]')).toEqual([]);

    await router.navigateByUrl(unmappedPage.path);

    expect(contentsOf(doc, 'meta[name="robots"]')).toEqual([]);
    expect(hrefsOf(doc, 'link[rel="canonical"]')).toEqual([`${SITE_ORIGIN}${unmappedPage.path}`]);
  });
});
