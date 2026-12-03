import type { CmsPage, CmsUrl, PageStatus } from '../app/domain/models/cms.interface';
import { PageType } from '../app/domain/models/page-type.enum';

const E2E_INITIAL_PAGE: CmsPage = {
  id: 'page-1',
  title: 'Home Page',
  type: PageType.Home,
  lang: 'pt',
  content: '<p>Home content</p>',
  metadata: { location: 'index' }
};

export const ADMIN_E2E_FIXTURES = {
  initialTitle: E2E_INITIAL_PAGE.title,
  updatedTitle: 'Updated Home Title',
  pageEndpointFragment: `/api/v1/pages/${E2E_INITIAL_PAGE.id}`,
  createPageResponse(title: string): CmsPage {
    return { ...E2E_INITIAL_PAGE, title };
  },
  createUrlsResponse(title: string): readonly Record<string, unknown>[] {
    return [
      {
        id: 'u1',
        url: 'index',
        lang: E2E_INITIAL_PAGE.lang,
        pageId: E2E_INITIAL_PAGE.id,
        page: {
          id: E2E_INITIAL_PAGE.id,
          title,
          type: E2E_INITIAL_PAGE.type,
          lang: E2E_INITIAL_PAGE.lang,
          location: 'index',
          metadata: E2E_INITIAL_PAGE.metadata
        }
      }
    ];
  }
};

const PUBLISHED_HOME_PT: CmsPage = {
  id: 'page-home-pt',
  title: 'Capa',
  content: '<p>Capa PT</p>',
  type: PageType.Home,
  lang: 'pt',
  status: 'published',
  metadata: { location: 'front-cover' }
};

const PUBLISHED_HOME_EN: CmsPage = {
  id: 'page-home-en',
  title: 'Front Cover',
  content: '<p>Cover copy</p>',
  type: PageType.Home,
  lang: 'en',
  status: 'published',
  metadata: { location: 'front-cover' }
};

const DRAFT_CHAPTER_PT: CmsPage = {
  id: 'page-ch8-pt',
  title: 'Ideias para Habitação',
  content: '<p>Conteúdo habitação PT</p>',
  type: PageType.Chapter,
  lang: 'pt',
  status: 'draft' as PageStatus,
  metadata: { location: 'VIII', seoTitle: 'Ideias para Habitação' }
};

const DRAFT_CHAPTER_EN: CmsPage = {
  id: 'page-ch8-en',
  title: 'Housing Ideas',
  content: '<p>Housing content EN</p>',
  type: PageType.Chapter,
  lang: 'en',
  status: 'draft' as PageStatus,
  metadata: { location: 'VIII', seoTitle: 'Housing Ideas' }
};

export const ADMIN_DRAFT_FIXTURES = {
  draftChapterPt: DRAFT_CHAPTER_PT,
  draftChapterEn: DRAFT_CHAPTER_EN,
  publishedHomePt: PUBLISHED_HOME_PT,
  publishedHomeEn: PUBLISHED_HOME_EN,
  urls: [
    {
      id: 'url-home-pt-pub',
      url: '',
      page_id: PUBLISHED_HOME_PT.id,
      lang: 'pt',
      expand: { page_id: PUBLISHED_HOME_PT }
    },
    {
      id: 'url-ch8-pt-draft',
      url: 'ideias-para-habitacao',
      page_id: DRAFT_CHAPTER_PT.id,
      lang: 'pt',
      expand: { page_id: DRAFT_CHAPTER_PT }
    },
    {
      id: 'url-home-en-pub',
      url: '',
      page_id: PUBLISHED_HOME_EN.id,
      lang: 'en',
      expand: { page_id: PUBLISHED_HOME_EN }
    },
    {
      id: 'url-ch8-en-draft',
      url: 'housing-ideas',
      page_id: DRAFT_CHAPTER_EN.id,
      lang: 'en',
      expand: { page_id: DRAFT_CHAPTER_EN }
    }
  ] as CmsUrl[]
};
