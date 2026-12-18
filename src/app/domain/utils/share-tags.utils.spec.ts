import { SITE_ORIGIN } from '../constants/site';
import { SHARE_FIELDS, SHARE_IMAGE_ROWS, SHARE_TEXT_FIXTURES } from '../../../mocks/share-text.mock';
import { buildShareTags, buildStructuredData, type ShareFields, type ShareTag } from './share-tags.utils';

function sharedFields(lang: string, location: string): ShareFields {
  return {
    lang,
    location,
    path: `/${lang}/page`,
    title: SHARE_FIELDS.title,
    description: SHARE_FIELDS.description,
    homeTitle: SHARE_FIELDS.homeTitle,
    languages: SHARE_FIELDS.languages
  };
}

function contentOf(tags: readonly ShareTag[], key: string): string | undefined {
  return tags.find((tag) => tag.key === key)?.content;
}

describe('structured data', () => {
  it('should keep a home page title from closing the Person JSON-LD script early', () => {
    const block = buildStructuredData({
      ...sharedFields('en', SHARE_FIELDS.unmappedLocation),
      homeTitle: SHARE_TEXT_FIXTURES.hostileHomeTitle
    });

    expect(block).not.toContain('<');
    expect(JSON.parse(block)['@graph'][0].jobTitle).toBe(SHARE_TEXT_FIXTURES.hostileJobTitle);
  });
});

describe('share image', () => {
  it.each(SHARE_IMAGE_ROWS)(
    'should give the page of location $location one image for every language and an alt text in the language of the page',
    ({ location, file, ptAlt }) => {
      const byLanguage = SHARE_FIELDS.languages.map((lang) => buildShareTags(sharedFields(lang, location)));

      byLanguage.forEach((tags) => {
        expect(contentOf(tags, 'og:image')).toBe(`${SITE_ORIGIN}/images/${file}`);
        expect(contentOf(tags, 'twitter:image')).toBe(`${SITE_ORIGIN}/images/${file}`);
        expect(contentOf(tags, 'og:image:alt')).toBe(contentOf(tags, 'twitter:image:alt'));
      });
      expect(contentOf(byLanguage[0], 'og:image:alt')).toBe(ptAlt);
      const alts = byLanguage.map((tags) => contentOf(tags, 'og:image:alt'));
      expect(new Set(alts).size).toBe(SHARE_FIELDS.languages.length);
    }
  );

  it('should keep the share image of its language and the home title alt on every other page', () => {
    const tags = buildShareTags(sharedFields('de', SHARE_FIELDS.unmappedLocation));

    expect(contentOf(tags, 'og:image')).toBe(`${SITE_ORIGIN}/images/share-de.jpg`);
    expect(contentOf(tags, 'twitter:image')).toBe(`${SITE_ORIGIN}/images/share-de.jpg`);
    expect(contentOf(tags, 'og:image:alt')).toBe(SHARE_FIELDS.homeAlt);
    expect(contentOf(tags, 'og:image:width')).toBe('1200');
    expect(contentOf(tags, 'og:image:height')).toBe('630');
  });
});
