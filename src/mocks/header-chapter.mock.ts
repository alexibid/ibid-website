import type { CmsPage, CmsUrl } from '../app/domain/models/cms.interface';
import { PageType } from '../app/domain/models/page-type.enum';
import type { ContentReadRepository } from '../app/domain/repositories/content.repository';

function headerPage(lang: string, type: PageType, location: string, title: string): CmsPage {
  return { id: `${lang}-${location}`, title, type, lang, content: `<p>${title}</p>`, metadata: { location } };
}

function headerUrl(url: string, page: CmsPage): CmsUrl {
  return { id: `url-${page.id}`, url, page_id: page.id, lang: page.lang, expand: { page_id: page } };
}

const HEADER_PAGES: readonly CmsPage[] = [
  headerPage('en', PageType.Home, 'front-cover', 'Frontend Engineer'),
  headerPage('en', PageType.Home, 'index', 'Index'),
  headerPage('en', PageType.Chapter, 'I', 'Frontend Journey'),
  headerPage('en', PageType.Chapter, 'II', 'Design Systems'),
  headerPage('en', PageType.Exit, 'contact-form', 'Contact Form'),
  headerPage('es', PageType.Home, 'front-cover', 'Ingeniero Frontend'),
  headerPage('es', PageType.Home, 'index', 'Índice'),
  headerPage('es', PageType.Chapter, 'I', 'Trayectoria Frontend'),
  headerPage('es', PageType.Chapter, 'II', 'Sistemas de Diseño'),
  headerPage('es', PageType.Exit, 'contact-form', 'Formulario de Contacto')
];

const HEADER_URL_PATHS: Readonly<Record<string, string>> = {
  'en-front-cover': '',
  'en-index': 'index',
  'en-I': 'frontend-journey',
  'en-II': 'design-systems',
  'en-contact-form': 'contact',
  'es-front-cover': '',
  'es-index': 'indice',
  'es-I': 'trayectoria-frontend',
  'es-II': 'sistemas-de-diseno',
  'es-contact-form': 'contacto'
};

const HEADER_URLS: readonly CmsUrl[] = HEADER_PAGES.map((page) =>
  headerUrl(HEADER_URL_PATHS[page.id], page)
);

const HEADER_MENU_TITLES: Readonly<Record<string, readonly string[]>> = {
  es: ['Ingeniero Frontend', 'Índice', 'Trayectoria Frontend', 'Sistemas de Diseño', 'Formulario de Contacto'],
  en: ['Frontend Engineer', 'Index', 'Frontend Journey', 'Design Systems', 'Contact Form']
};

export const HEADER_CHAPTERS = {
  startLang: 'es',
  switchedLang: 'en',
  firstChapter: {
    es: { url: '/es/trayectoria-frontend', slug: 'es/trayectoria-frontend', title: 'Trayectoria Frontend', label: 'Capítulo I' },
    en: { url: '/en/frontend-journey', slug: 'en/frontend-journey', title: 'Frontend Journey', label: 'Chapter I' }
  },
  secondChapter: {
    es: { url: '/es/sistemas-de-diseno', slug: 'es/sistemas-de-diseno', title: 'Sistemas de Diseño', label: 'Capítulo II' }
  },
  contact: { url: '/es/contacto', slug: 'es/contacto' },
  menuTitles: HEADER_MENU_TITLES
};

export function createHeaderChapterRepository(): ContentReadRepository {
  return {
    loadSections: async (type, lang) =>
      HEADER_PAGES.filter((page) => page.type === type && page.lang === lang),
    getUrls: async () => [...HEADER_URLS],
    getPages: async () => [...HEADER_PAGES],
    getPage: async (id) => {
      const found = HEADER_PAGES.find((page) => page.id === id);
      if (!found) {
        throw new Error(`Page not found: ${id}`);
      }
      return found;
    }
  };
}
