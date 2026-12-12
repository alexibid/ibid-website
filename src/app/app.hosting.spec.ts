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

  it('should serve the folder of the finished site', () => {
    expect(HOSTING_BUILD.site().public).toBe('dist/ibid-website/browser');
  });

  it('should not rewrite unknown addresses to any page', () => {
    const { rewrites } = HOSTING_BUILD.site();

    expect(HOSTING_BUILD.rewritesToPage()).toEqual([]);
    expect(rewrites.map((rewrite) => rewrite.source)).toEqual(['/api/v1/contact']);
    expect(rewrites[0].function).toBeDefined();
  });

  it('should answer unknown addresses and the old editor address with 404.html', async () => {
    const files = ['404.html', 'en/index.html', 'index.html'];
    const root = await HOSTING_BUILD.write(files);
    const served = await HOSTING_BUILD.list(root);

    expect(served).toContain('404.html');
    for (const address of ['admin', 'admin/index.html', 'admin/en/index.html', 'admin.html']) {
      expect(served, address).not.toContain(address);
    }
    expect(HOSTING_BUILD.rewritesToPage()).toEqual([]);
  });

  it('should never cache the not-found page or the old editor address as immutable', () => {
    expect(HOSTING_BUILD.headersFor('/404.html', 'Cache-Control')).toEqual(['no-cache']);
    expect(HOSTING_BUILD.headersFor('/admin', 'Cache-Control')).toEqual(['no-cache']);
    expect(HOSTING_BUILD.headersFor('/admin/en', 'Cache-Control')).toEqual(['no-cache']);
  });

  it('should keep page files and language folders fresh with no-cache', () => {
    const pages = ['/', '/pt', '/en', '/es', '/fr', '/en/chapter-i', '/index.html', '/i18n/en_ALL'];
    for (const page of pages) {
      expect(HOSTING_BUILD.headersFor(page, 'Cache-Control'), page).toEqual(['no-cache']);
    }
  });

  it('should keep hashed assets immutable for one year', () => {
    const immutable = 'public, max-age=31536000, immutable';
    const assets = [
      '/main-AbCdEf12.js',
      '/styles-AbCdEf12.css',
      '/fonts/inter-v12.woff2'
    ];
    for (const asset of assets) {
      expect(HOSTING_BUILD.headersFor(asset, 'Cache-Control'), asset).toEqual([immutable]);
    }
  });

  it('should cache hashed images for one year and plain images for one day', () => {
    const hashed = HOSTING_BUILD.headersFor('/images/photo-1a2b3c4d.webp', 'Cache-Control');
    const plain = HOSTING_BUILD.headersFor('/images/photo.webp', 'Cache-Control');

    expect(hashed.at(-1)).toBe('public, max-age=31536000, immutable');
    expect(plain.at(-1)).toBe('public, max-age=86400, no-transform');
    expect(plain).not.toContain('public, max-age=31536000, immutable');
  });

  it('should redirect only /fr/coordonnees to /fr/contact with a 301', () => {
    expect(HOSTING_BUILD.site().redirects).toEqual([
      { source: '/fr/coordonnees', destination: '/fr/contact', type: 301 }
    ]);
  });
});
