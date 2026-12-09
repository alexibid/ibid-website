import { vi } from 'vitest';
import type { CmsPage, CmsUrl } from '../app/domain/models/cms.interface';
import { PageType } from '../app/domain/models/page-type.enum';
import type { ContentReadRepository } from '../app/domain/repositories/content.repository';

const PREVIEW_DATA_URI =
  'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=';

const APPROVED_ATTRIBUTES_HTML =
  `<figure class="media-slot" id="media-slot-ch1-hero">` +
  `<img src="/images/hero.webp" alt="Hero" loading="lazy" decoding="async" data-caption="Hero caption" data-preview="${PREVIEW_DATA_URI}">` +
  `</figure><p id="intro-copy">Formatted <strong>HTML</strong></p>`;

const UNSAFE_HTML =
  `<p id="safe-node">Safe copy</p>` +
  `<script>window.__xss = 1</script>` +
  `<iframe src="https://evil.example"></iframe>` +
  `<svg onload="alert(1)"></svg>` +
  `<img src="/images/pic.webp" alt="Pic" onerror="alert(2)">` +
  `<a href="javascript:alert(3)" onclick="alert(4)">Bad link</a>` +
  `<img src="data:text/html,<script>alert(5)</script>" alt="Bad img">`;

const COMBINED_SECTION_HTML = `${APPROVED_ATTRIBUTES_HTML}${UNSAFE_HTML}`;

const COVER_PAGE: CmsPage = {
  id: 'safe-cover-pt',
  title: 'Capa',
  content: COMBINED_SECTION_HTML,
  type: PageType.Home,
  lang: 'pt',
  metadata: { location: 'front-cover' }
};

const PREFACE_PAGE: CmsPage = {
  id: 'safe-preface-pt',
  title: 'Prefácio',
  content: COMBINED_SECTION_HTML,
  type: PageType.Home,
  lang: 'pt',
  metadata: { location: 'preface' }
};

const CHAPTER_PAGE: CmsPage = {
  id: 'safe-chapter-pt',
  title: 'Capítulo I',
  content: COMBINED_SECTION_HTML,
  type: PageType.Chapter,
  lang: 'pt',
  metadata: { location: 'I' }
};

const CONTACT_INTRO_PAGE: CmsPage = {
  id: 'safe-contact-pt',
  title: 'Contactos',
  content: COMBINED_SECTION_HTML,
  type: PageType.Exit,
  lang: 'pt',
  metadata: { location: 'contact-form' }
};

const ABOUT_PAGE: CmsPage = {
  id: 'safe-about-pt',
  title: 'Sobre',
  content: COMBINED_SECTION_HTML,
  type: PageType.Exit,
  lang: 'pt',
  metadata: { location: 'about' }
};

const ALL_PAGES: CmsPage[] = [
  COVER_PAGE,
  PREFACE_PAGE,
  CHAPTER_PAGE,
  CONTACT_INTRO_PAGE,
  ABOUT_PAGE
];

const ALL_URLS: CmsUrl[] = [
  { id: 'url-safe-cover', url: '', page_id: COVER_PAGE.id, lang: 'pt', expand: { page_id: COVER_PAGE } },
  { id: 'url-safe-chapter', url: 'capitulo-1', page_id: CHAPTER_PAGE.id, lang: 'pt', expand: { page_id: CHAPTER_PAGE } },
  { id: 'url-safe-exit', url: 'contactos', page_id: CONTACT_INTRO_PAGE.id, lang: 'pt', expand: { page_id: CONTACT_INTRO_PAGE } }
];

export const SAFE_HTML_FIXTURES = {
  previewDataUri: PREVIEW_DATA_URI,
  approvedAttributesHtml: APPROVED_ATTRIBUTES_HTML,
  unsafeHtml: UNSAFE_HTML,
  coverPage: COVER_PAGE,
  prefacePage: PREFACE_PAGE,
  chapterPage: CHAPTER_PAGE,
  contactIntroPage: CONTACT_INTRO_PAGE,
  aboutPage: ABOUT_PAGE,
  edgeCaseInputs: {
    empty: '',
    whitespace: '   \n\t  ',
    plainText: 'Plain chapter text without tags',
    malformed: '<p>Unclosed paragraph<strong>bold'
  },
  createRepository(): ContentReadRepository {
    return {
      loadSections: vi.fn(async (type: PageType, lang: string) =>
        ALL_PAGES.filter((page) => page.type === type && page.lang === lang)
      ),
      getUrls: vi.fn(async () => [...ALL_URLS]),
      getPages: vi.fn(async (query?: { type?: string; lang?: string }) =>
        ALL_PAGES.filter(
          (page) =>
            (!query?.type || page.type === query.type) &&
            (!query?.lang || page.lang === query.lang)
        )
      ),
      getPage: vi.fn(async (id: string) => {
        const found = ALL_PAGES.find((page) => page.id === id);
        if (!found) {
          throw new Error(`Page not found: ${id}`);
        }
        return found;
      })
    };
  }
};
