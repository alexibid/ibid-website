import { SITE_AUTHOR, SITE_NAME, SITE_ORIGIN } from '../constants/site';

export interface ShareTag {
  readonly attribute: 'property' | 'name';
  readonly key: string;
  readonly content: string;
}

export interface ShareFields {
  readonly lang: string;
  readonly path: string;
  readonly title: string;
  readonly description: string;
  readonly homeTitle: string;
  readonly languages: readonly string[];
}

const LOCALES: Readonly<Record<string, string>> = {
  pt: 'pt_PT',
  en: 'en_US',
  es: 'es_ES',
  fr: 'fr_FR',
  de: 'de_DE'
};
const TITLE_DIVIDER = '—';

function openGraph(key: string, content: string): ShareTag {
  return { attribute: 'property', key: `og:${key}`, content };
}

function twitter(key: string, content: string): ShareTag {
  return { attribute: 'name', key: `twitter:${key}`, content };
}

export function buildShareTags(fields: ShareFields): readonly ShareTag[] {
  const image = `${SITE_ORIGIN}/images/share-${fields.lang}.jpg`;
  const imageAlt = `${SITE_NAME} ${fields.homeTitle}`;
  const alternates = [...new Set(fields.languages)].filter((lang) => lang !== fields.lang);
  return [
    openGraph('type', 'website'),
    openGraph('site_name', SITE_NAME),
    openGraph('title', fields.title),
    openGraph('description', fields.description),
    openGraph('url', `${SITE_ORIGIN}${fields.path}`),
    openGraph('locale', LOCALES[fields.lang] ?? ''),
    ...alternates.map((lang) => openGraph('locale:alternate', LOCALES[lang] ?? '')),
    openGraph('image', image),
    openGraph('image:type', 'image/jpeg'),
    openGraph('image:width', '1200'),
    openGraph('image:height', '630'),
    openGraph('image:alt', imageAlt),
    twitter('card', 'summary_large_image'),
    twitter('title', fields.title),
    twitter('description', fields.description),
    twitter('image', image),
    twitter('image:alt', imageAlt)
  ];
}

export function buildStructuredData(homeTitle: string): string {
  const jobTitle = homeTitle.split(TITLE_DIVIDER)[1]?.trim();
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: SITE_AUTHOR.name,
    url: `${SITE_ORIGIN}/`,
    ...(jobTitle ? { jobTitle } : {}),
    sameAs: SITE_AUTHOR.profiles
  }).replace(/</g, '\\u003c');
}
