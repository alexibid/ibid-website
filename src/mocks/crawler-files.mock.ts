import type { BuiltPage, SitemapEntry } from '../app/domain/utils/crawler-files.utils';

export const FAKE_ORIGIN = 'https://fake-site.example';

export const ESCAPED_SITEMAP_ENTRY: SitemapEntry = {
  location: `${FAKE_ORIGIN}/a?b=1&amp;c=<2>`,
  alternates: []
};

export function fakePage(
  route: string,
  canonicalPath: string,
  extraLinks: readonly string[] = []
): BuiltPage {
  const links = [
    canonicalPath ? `<link rel="canonical" href="${FAKE_ORIGIN}${canonicalPath}">` : '',
    `<link rel="alternate" href="${FAKE_ORIGIN}/aa/fake" hreflang="aa">`,
    `<link rel="alternate" href="${FAKE_ORIGIN}/bb/fake" hreflang="bb">`,
    `<link rel="alternate" href="${FAKE_ORIGIN}/aa/fake" hreflang="x-default">`,
    '<link rel="alternate" type="application/rss+xml" href="/feed.xml">',
    '<link rel="stylesheet" href="layout-abcdefgh.css">',
    ...extraLinks
  ];
  return { route, html: `<html><head>${links.join('')}</head><body></body></html>` };
}
