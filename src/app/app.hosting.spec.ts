import { HOSTING_BUILD } from '../mocks/hosting-headers.mock';

describe('hosting header rules', () => {
  afterEach(async () => {
    await HOSTING_BUILD.remove();
  });

  it('should apply X-Robots-Tag: noindex to files under /pages/, PDFs, and non-page assets', async () => {
    const files = [
      '500-fatal.html',
      'data.json',
      'docs/feed.xml',
      'docs/notes.txt',
      'docs/sample.pdf',
      'index.csr.html',
      'manifest.webmanifest',
      'pages/en/intro.md',
      'pages/pt/sample.html',
      'sample.pdf',
      'sub/foo.txt'
    ];
    const root = await HOSTING_BUILD.write(files);

    expect(await HOSTING_BUILD.list(root)).toEqual(files);
    for (const file of files) {
      expect(HOSTING_BUILD.headersFor(HOSTING_BUILD.urlOf(file), 'X-Robots-Tag'), file).toEqual([
        'noindex'
      ]);
    }
  });

  it('should not apply a noindex header to normal pages, robots.txt, or sitemap.xml', async () => {
    const pages = [
      'en/index.html',
      'index.html',
      'llms.txt',
      'pt/chapter-one/index.html',
      'pt/index.html',
      'robots.txt',
      'sitemap.xml'
    ];
    const root = await HOSTING_BUILD.write(pages);

    expect(await HOSTING_BUILD.list(root)).toEqual(pages);
    for (const page of pages) {
      expect(HOSTING_BUILD.headersFor(HOSTING_BUILD.urlOf(page), 'X-Robots-Tag'), page).toEqual([]);
    }
  });

  it('should preserve the cache and Vary rules alongside X-Robots-Tag', () => {
    expect(HOSTING_BUILD.headersFor('/', 'Vary')).toEqual(['Accept-Language, Cookie']);
    expect(HOSTING_BUILD.headersFor('/pt', 'Cache-Control')).toEqual(['no-cache']);
    expect(HOSTING_BUILD.headersFor('/main-AbCdEf12.js', 'Cache-Control')).toEqual([
      'public, max-age=31536000, immutable'
    ]);
    expect(HOSTING_BUILD.headersFor('/favicon.ico', 'Cache-Control')).toEqual([
      'public, max-age=86400'
    ]);
  });
});
