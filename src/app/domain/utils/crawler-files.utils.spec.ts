import { ESCAPED_SITEMAP_ENTRY, FAKE_ORIGIN, fakePage } from '../../../mocks/crawler-files.mock';
import { SITE_ORIGIN } from '../constants/site';
import { buildRobots, buildSitemap, sitemapEntriesOf, sitemapUrlOf } from './crawler-files.utils';

describe('crawler files', () => {
  it('should list only pages whose canonical matches their own route, once each', () => {
    const entries = sitemapEntriesOf([
      fakePage('/', ''),
      fakePage('/aa/fake', '/aa/fake'),
      fakePage('/aa/fake', '/aa/fake'),
      fakePage('/bb/fake', '/bb/fake'),
      fakePage('/bb/copy', '/bb/fake')
    ]);

    expect(entries.map((entry) => entry.location)).toEqual([`${FAKE_ORIGIN}/aa/fake`, `${FAKE_ORIGIN}/bb/fake`]);
  });

  it('should keep one alternate per language and address with x-default pointing to /', () => {
    const [entry] = sitemapEntriesOf([
      fakePage('/aa/fake', '/aa/fake', [
        `<link rel="alternate" href="${FAKE_ORIGIN}/aa/duplicate" hreflang="aa">`,
        `<link rel="alternate" href="${FAKE_ORIGIN}/bb/fake" hreflang="cc">`
      ])
    ]);

    expect(entry.alternates).toEqual([
      { hreflang: 'aa', href: `${FAKE_ORIGIN}/aa/fake` },
      { hreflang: 'bb', href: `${FAKE_ORIGIN}/bb/fake` },
      { hreflang: 'x-default', href: `${SITE_ORIGIN}/` }
    ]);
  });

  it('should write a sitemap with loc and xhtml alternates and no invented fields', () => {
    const sitemap = buildSitemap(sitemapEntriesOf([fakePage('/aa/fake', '/aa/fake')]));
    const document = new DOMParser().parseFromString(sitemap, 'application/xml');

    expect(document.querySelector('parsererror')).toBeNull();
    expect(document.getElementsByTagName('loc')[0]?.textContent).toBe(`${FAKE_ORIGIN}/aa/fake`);
    expect(document.getElementsByTagName('xhtml:link')).toHaveLength(3);
    expect(sitemap).not.toMatch(/lastmod|priority|changefreq/);
  });

  it('should escape XML special characters in addresses', () => {
    const sitemap = buildSitemap([ESCAPED_SITEMAP_ENTRY]);

    expect(sitemap).toContain(`<loc>${FAKE_ORIGIN}/a?b=1&amp;c=&lt;2&gt;</loc>`);
  });

  it('should allow search and AI crawlers in robots, point them at the sitemap and keep them off admin and api', () => {
    const entries = sitemapEntriesOf([fakePage('/aa/fake', '/aa/fake')]);
    const robots = buildRobots(sitemapUrlOf(entries));

    expect(robots).toBe(
      'User-agent: *\nUser-agent: GPTBot\nUser-agent: ClaudeBot\nUser-agent: PerplexityBot\nUser-agent: Google-Extended\n' +
        `Allow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${FAKE_ORIGIN}/sitemap.xml\n`
    );
  });

  it('should refuse to build a sitemap address when no page has a matching canonical', () => {
    expect(() => sitemapUrlOf([])).toThrowError(/no sitemap/);
  });
});
