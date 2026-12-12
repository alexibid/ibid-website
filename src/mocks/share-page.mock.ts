import type { Type } from '@angular/core';
import type { Routes } from '@angular/router';
import type { CmsPage, CmsUrl } from '../app/domain/models/cms.interface';
import {
  ALL_SUPPORTED_LANGUAGE_CODES,
  MOCK_I18N_PAGES,
  MOCK_I18N_URLS,
  createMockContentReadRepository
} from './i18n.mock';

function homeTitleOf(lang: string): string {
  return `Fake ${lang} home — Fake role`;
}

function describedHome(page: CmsPage): CmsPage {
  if (page.metadata?.location !== 'front-cover') return page;
  const metadata = { ...page.metadata, seoDescription: `Fake ${page.lang} home summary` };
  return { ...page, title: homeTitleOf(page.lang), metadata };
}

const PAGES: CmsPage[] = MOCK_I18N_PAGES.map(describedHome);

const URLS: CmsUrl[] = MOCK_I18N_URLS.map((record) => ({
  ...record,
  expand: { page_id: PAGES.find((page) => page.id === record.page_id) ?? PAGES[0] }
}));

const PRODUCT_ROUTE_DATA = { title: 'tshirtsqfalam', lang: 'fr', location: 'V' } as const;
const NOT_FOUND_ROUTE_DATA = { title: 'Page non trouvée', lang: 'fr', noindex: true } as const;

function routesFor(component: Type<unknown>): Routes {
  const homes = ALL_SUPPORTED_LANGUAGE_CODES.map((lang) => ({
    path: lang,
    component,
    data: {
      title: homeTitleOf(lang),
      lang,
      location: 'front-cover',
      metadata: { seoDescription: `Fake ${lang} home summary` }
    }
  }));
  const preface = { path: 'en/preface', component, data: { title: 'Preface', lang: 'en', location: 'preface' } };
  const product = { path: 'fr/tshirtsqfalam', component, data: PRODUCT_ROUTE_DATA };
  const missing = { path: 'fr/introuvable', component, data: NOT_FOUND_ROUTE_DATA };
  return [...homes, preface, product, missing];
}

export const SHARE_PAGE_FIXTURES = {
  createRepository: () => createMockContentReadRepository(PAGES, URLS),
  routesFor,
  headTags: [
    'link[rel="canonical"], link[rel="alternate"], meta[name="description"]',
    'meta[property^="og:"], meta[name^="twitter:"], meta[name="robots"], script[type="application/ld+json"]'
  ].join(', '),
  sharedPages: [
    {
      path: '/pt',
      title: `ibid. | ${homeTitleOf('pt')}`,
      description: 'Fake pt home summary',
      image: '/images/share-pt.jpg',
      locale: 'pt_PT'
    },
    {
      path: '/en/preface',
      title: 'ibid. | Preface',
      description: 'Fake en home summary',
      image: '/images/share-en.jpg',
      locale: 'en_US'
    }
  ],
  productPage: {
    path: '/fr/tshirtsqfalam',
    image: '/images/share-tshirtsqfalam.jpg',
    alt: "Sweat bleu personnalisé dans l'application tshirtsqfalam",
    otherLanguageUrl: '/en'
  },
  unmappedPage: { path: '/en/preface', image: '/images/share-en.jpg', alt: 'ibid. Fake en home — Fake role' },
  notFoundPage: { path: '/fr/introuvable', documentTitle: 'ibid. | Page non trouvée' },
  person: {
    '@type': 'Person',
    name: 'Alexandre Santos',
    jobTitle: 'Fake role',
    sameAs: ['https://github.com/alexibid', 'https://www.linkedin.com/in/alexandre-santos-0b480b17/']
  }
} as const;
