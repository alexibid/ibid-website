import { SHARED_IMAGES, isSharedImageLocation } from '../constants/share-images';
import { isSupportedLanguage } from '../constants/languages';
import { SITE_AUTHOR, SITE_NAME, SITE_ORIGIN } from '../constants/site';

export interface ShareTag {
  readonly attribute: 'property' | 'name';
  readonly key: string;
  readonly content: string;
}

export interface ShareFields {
  readonly lang: string;
  readonly path: string;
  readonly location: string;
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

interface ShareImage {
  readonly url: string;
  readonly alt: string;
}

function resolveShareImage(fields: ShareFields): ShareImage {
  if (isSharedImageLocation(fields.location) && isSupportedLanguage(fields.lang)) {
    const shared = SHARED_IMAGES[fields.location];
    return { url: `${SITE_ORIGIN}/images/${shared.file}`, alt: shared.alt[fields.lang] };
  }
  return {
    url: `${SITE_ORIGIN}/images/share-${fields.lang}.jpg`,
    alt: `${SITE_NAME} ${fields.homeTitle}`
  };
}

export function buildShareTags(fields: ShareFields): readonly ShareTag[] {
  const image = resolveShareImage(fields);
  const alternates = [...new Set(fields.languages)].filter((lang) => lang !== fields.lang);
  return [
    openGraph('type', 'website'),
    openGraph('site_name', SITE_NAME),
    openGraph('title', fields.title),
    openGraph('description', fields.description),
    openGraph('url', `${SITE_ORIGIN}${fields.path}`),
    openGraph('locale', LOCALES[fields.lang] ?? ''),
    ...alternates.map((lang) => openGraph('locale:alternate', LOCALES[lang] ?? '')),
    openGraph('image', image.url),
    openGraph('image:type', 'image/jpeg'),
    openGraph('image:width', '1200'),
    openGraph('image:height', '630'),
    openGraph('image:alt', image.alt),
    twitter('card', 'summary_large_image'),
    twitter('title', fields.title),
    twitter('description', fields.description),
    twitter('image', image.url),
    twitter('image:alt', image.alt)
  ];
}

export function buildStructuredData(fields: ShareFields): string {
  const jobTitle = fields.homeTitle.split(TITLE_DIVIDER)[1]?.trim();
  const personId = `${SITE_ORIGIN}/#person`;
  const person = {
    '@type': 'Person',
    '@id': personId,
    name: SITE_AUTHOR.name,
    url: `${SITE_ORIGIN}${fields.path}`,
    image: resolveShareImage(fields).url,
    inLanguage: fields.lang,
    ...(fields.description ? { description: fields.description } : {}),
    ...(jobTitle ? { jobTitle } : {}),
    sameAs: SITE_AUTHOR.profiles
  };
  const webSite = {
    '@type': 'WebSite',
    '@id': `${SITE_ORIGIN}/#website`,
    name: SITE_NAME,
    url: `${SITE_ORIGIN}/`,
    inLanguage: [...new Set(fields.languages)],
    publisher: { '@id': personId },
    author: { '@id': personId }
  };
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': [person, webSite] }).replace(/</g, '\\u003c');
}
