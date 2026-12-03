import { BASE_PAGES, BASE_URLS } from './static-export-base-fixtures.mock';

export const DRAFT_EXPORT_FIXTURES = {
  draftCreatePayload: {
    id: 'draft-page-1',
    title: 'Draft Note',
    content: '<p>Unpublished draft content</p>',
    type: 'chapter',
    lang: 'pt',
    status: 'draft' as const,
    location: 'IX',
    metadata: { location: 'IX', seoTitle: 'Draft Note' }
  },
  richPageWithImage: {
    id: 'chapter-rich-1',
    title: 'Rich Chapter',
    content: '<p>Intro</p><figure class="media-slot"><img src="/images/hero.webp" alt="Hero"></figure>',
    type: 'chapter',
    lang: 'pt',
    status: 'published' as const,
    location: 'II',
    metadata: { location: 'II', seoTitle: 'Rich Chapter', seoDescription: 'Summary' }
  },
  pagesWithDrafts: [
    ...BASE_PAGES,
    {
      id: 'draft-home-pt',
      title: 'Draft Home',
      content: '<p>Draft home</p>',
      type: 'home',
      lang: 'pt',
      status: 'draft',
      location: 'preface',
      metadata: { location: 'preface' }
    },
    {
      id: 'draft-chapter-pt',
      title: 'Draft Chapter',
      content: '<p>Draft chapter</p>',
      type: 'chapter',
      lang: 'pt',
      status: 'draft',
      location: 'VIII',
      metadata: { location: 'VIII' }
    }
  ],
  urlsWithDrafts: [
    ...BASE_URLS,
    { id: 'url-draft-home', url: 'rascunho-home', lang: 'pt', pageId: 'draft-home-pt' },
    { id: 'url-draft-chapter', url: 'ideias-para-habitacao', lang: 'pt', pageId: 'draft-chapter-pt' }
  ],
  chapterEightPages: [
    {
      id: 'ch8-pt',
      title: 'Ideias para Habitação',
      content: '<p>Habitação PT</p>',
      type: 'chapter',
      lang: 'pt',
      status: 'published',
      location: 'VIII',
      metadata: { location: 'VIII' }
    },
    {
      id: 'ch8-en',
      title: 'Housing Ideas',
      content: '<p>Housing EN</p>',
      type: 'chapter',
      lang: 'en',
      status: 'published',
      location: 'VIII',
      metadata: { location: 'VIII' }
    },
    {
      id: 'ch8-es',
      title: 'Ideas de Vivienda',
      content: '<p>Vivienda ES</p>',
      type: 'chapter',
      lang: 'es',
      status: 'published',
      location: 'VIII',
      metadata: { location: 'VIII' }
    },
    {
      id: 'ch8-fr',
      title: 'Idées Logement',
      content: '<p>Logement FR</p>',
      type: 'chapter',
      lang: 'fr',
      status: 'published',
      location: 'VIII',
      metadata: { location: 'VIII' }
    },
    {
      id: 'ch8-de',
      title: 'Wohnideen',
      content: '<p>Wohnen DE</p>',
      type: 'chapter',
      lang: 'de',
      status: 'published',
      location: 'VIII',
      metadata: { location: 'VIII' }
    }
  ],
  chapterEightUrls: [
    { id: 'url-ch8-pt', url: 'ideias-para-habitacao', lang: 'pt', pageId: 'ch8-pt' },
    { id: 'url-ch8-en', url: 'housing-ideas', lang: 'en', pageId: 'ch8-en' },
    { id: 'url-ch8-es', url: 'ideas-de-vivienda', lang: 'es', pageId: 'ch8-es' },
    { id: 'url-ch8-fr', url: 'idees-logement', lang: 'fr', pageId: 'ch8-fr' },
    { id: 'url-ch8-de', url: 'wohnideen', lang: 'de', pageId: 'ch8-de' }
  ]
};
