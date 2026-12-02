import { createServer } from 'node:http';
import { createServer as createNetServer } from 'node:net';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { attributeOf, tagsOf } from './built-pages.mjs';

const RULE_IDS = Array.from({ length: 10 }, (_, i) => `DEV-DIFF-${String(i + 1).padStart(2, '0')}`);
const RESERVED_PORTS = new Set([4200, 4201, 4510]);
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};
const SOURCE_ATTRS = ['media', 'type', 'srcset', 'sizes', 'width', 'height'];
const IMG_ATTRS = ['src', 'srcset', 'sizes', 'alt', 'width', 'height', 'style'];
const NORMALIZERS = [
  ['DEV-DIFF-01', /<link\b[^>]*\bas="image"[^>]*>/gi, ''],
  ['DEV-DIFF-01', /\s+(?:fetchpriority|decoding|loading)="[^"]*"/gi, ''],
  ['DEV-DIFF-02', /<style\b[^>]*>[\s\S]*?<\/style>/gi, ''],
  ['DEV-DIFF-02', /<link\b[^>]*\bas="font"[^>]*>/gi, ''],
  ['DEV-DIFF-02', /<link\b[^>]*\brel="stylesheet"[^>]*>/gi, ''],
  ['DEV-DIFF-02', /<noscript>[\s\S]*?<\/noscript>/gi, ''],
  ['DEV-DIFF-02', /<script\b[^>]*\bid="website-stylesheets"[^>]*>[\s\S]*?<\/script>/gi, ''],
  ['DEV-DIFF-02', /<script\b[^>]*>function applyStyles[\s\S]*?<\/script>/gi, ''],
  ['DEV-DIFF-03', /<link\b[^>]*\brel="modulepreload"[^>]*>/gi, ''],
  ['DEV-DIFF-04', /(\/?images\/[^"'\s,>]+?)-[0-9a-f]{8}(\.(?:webp|avif|png|jpe?g|gif|svg))/gi, '$1$2'],
  ['DEV-DIFF-04', /<script\b[^>]*\bsrc="(?:main|chunk|polyfills)(?:-[^"]+)?\.js"[^>]*><\/script>/gi, ''],
  ['DEV-DIFF-07', /<script\b[^>]*\bid="ng-state"[^>]*>[\s\S]*?<\/script>/gi, ''],
  ['DEV-DIFF-08', /<script\b[^>]*>[^<]*serviceWorker[^<]*<\/script>/gi, ''],
  ['DEV-DIFF-10', /<script\b[^>]*recaptcha[^>]*>[\s\S]*?<\/script>/gi, ''],
  ['DEV-DIFF-05', /<!--[\s\S]*?-->/g, ''],
  ['DEV-DIFF-05', /\s+(?:ng-version|ngh|ng-server-context|jsaction|_ngcontent-[^=]+|_nghost-[^=]+)="[^"]*"/gi, ''],
  ['DEV-DIFF-05', /\s+(?:_ngcontent-[^\s>]+|_nghost-[^\s>]+)/gi, ''],
  ['DEV-DIFF-05', /<script\b[^>]*\bid="ng-event-dispatch-contract"[^>]*>[\s\S]*?<\/script>/gi, ''],
  ['DEV-DIFF-05', /<script\b[^>]*>window\.__jsaction_bootstrap[\s\S]*?<\/script>/gi, ''],
  ['DEV-DIFF-05', /<script\b[^>]*\bsrc="\/@vite\/client"[^>]*><\/script>/gi, '']
];

export function parseAcceptedDifferences(readmeMarkdown) {
  const sectionMatch = readmeMarkdown.match(/## Development vs\. published site[\s\S]*?(?=\n## |$)/);
  if (!sectionMatch) throw new Error('Missing "## Development vs. published site" section in README.md');
  const rows = [...sectionMatch[0].matchAll(/^\|\s*`?(DEV-DIFF-\d+)`?\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|/gm)];
  if (rows.length === 0) throw new Error('No accepted differences found in README.md');
  const seen = new Set();
  const entries = rows.map((match) => {
    const id = match[1].trim();
    if (seen.has(id)) throw new Error(`Duplicate accepted difference ${id} in README.md`);
    seen.add(id);
    if (!RULE_IDS.includes(id)) throw new Error(`Unknown accepted difference ${id} in README.md`);
    return { id, difference: match[2].trim(), reason: match[3].trim() };
  });
  for (const id of RULE_IDS) {
    if (!seen.has(id)) throw new Error(`Accepted difference ${id} is missing from README.md`);
  }
  return entries;
}

function normalizeSrcset(srcset) {
  return srcset.split(',').map((part) => part.trim()).filter(Boolean).join(', ');
}

function readAttrs(tag, keys) {
  const obj = {};
  for (const key of keys) {
    const val = attributeOf(tag, key);
    obj[key] = key === 'srcset' ? normalizeSrcset(val) : val;
  }
  return obj;
}

function parsePicture(pictureHtml, accepted, triggered) {
  let normalized = pictureHtml;
  if (accepted.has('DEV-DIFF-01')) {
    const stripped = normalized.replace(/\s+(?:fetchpriority|decoding|loading)="[^"]*"/gi, '');
    if (stripped !== normalized) triggered.add('DEV-DIFF-01');
    normalized = stripped;
  }
  if (accepted.has('DEV-DIFF-04')) {
    const unhashed = normalized.replace(NORMALIZERS[9][1], NORMALIZERS[9][2]);
    if (unhashed !== normalized) triggered.add('DEV-DIFF-04');
    normalized = unhashed;
  }
  const sources = tagsOf(normalized, 'source').map((tag) => readAttrs(tag, SOURCE_ATTRS));
  const img = readAttrs(tagsOf(normalized, 'img')[0] ?? '', IMG_ATTRS);
  return { sources, img };
}

function comparePictures(route, devHtml, buildHtml, accepted, triggered) {
  const devPics = devHtml.match(/<picture\b[^>]*>[\s\S]*?<\/picture>/gi) ?? [];
  const buildPics = buildHtml.match(/<picture\b[^>]*>[\s\S]*?<\/picture>/gi) ?? [];
  const diffs = [];
  if (devPics.length !== buildPics.length) {
    return [`${route}: picture count mismatch (dev ${devPics.length} vs build ${buildPics.length})`];
  }
  for (let i = 0; i < devPics.length; i++) {
    const devPic = parsePicture(devPics[i], accepted, triggered);
    const buildPic = parsePicture(buildPics[i], accepted, triggered);
    if (devPic.sources.length !== buildPic.sources.length) {
      diffs.push(`${route}: picture[${i}] <source> count mismatch (dev ${devPic.sources.length} vs build ${buildPic.sources.length})`);
      continue;
    }
    devPic.sources.forEach((src, j) => {
      for (const key of SOURCE_ATTRS) {
        if (src[key] !== buildPic.sources[j][key]) {
          diffs.push(`${route}: picture[${i}] source[${j}] ${key} mismatch ("${src[key]}" vs "${buildPic.sources[j][key]}")`);
        }
      }
    });
    for (const key of IMG_ATTRS) {
      if (devPic.img[key] !== buildPic.img[key]) {
        diffs.push(`${route}: picture[${i}] img ${key} mismatch ("${devPic.img[key]}" vs "${buildPic.img[key]}")`);
      }
    }
  }
  return diffs;
}

function normalizePair(devHtml, buildHtml, accepted, triggered) {
  let dev = devHtml;
  let build = buildHtml;
  if (accepted.has('DEV-DIFF-06') && (/quill\.snow\.css/i.test(dev) || /quill\.snow\.css/i.test(build))) {
    triggered.add('DEV-DIFF-06');
  }
  for (const [id, pattern, replacement] of NORMALIZERS) {
    if (!accepted.has(id)) continue;
    const nextDev = dev.replace(pattern, replacement);
    const nextBuild = build.replace(pattern, replacement);
    if (nextDev !== dev || nextBuild !== build) triggered.add(id);
    dev = nextDev;
    build = nextBuild;
  }
  if (accepted.has('DEV-DIFF-05')) {
    const collapse = (s) => s.replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();
    const nextDev = collapse(dev);
    const nextBuild = collapse(build);
    if (nextDev !== dev || nextBuild !== build) triggered.add('DEV-DIFF-05');
    dev = nextDev;
    build = nextBuild;
  }
  return [dev, build];
}

function firstDiffSnippet(a, b) {
  let idx = 0;
  while (idx < a.length && idx < b.length && a[idx] === b[idx]) idx++;
  const start = Math.max(0, idx - 30);
  return `dev="${a.slice(start, idx + 50)}" vs build="${b.slice(start, idx + 50)}"`;
}

export function comparePage({ route, devHtml, buildHtml, acceptedIds = RULE_IDS }) {
  const accepted = new Set(acceptedIds);
  const triggered = new Set();
  const differences = comparePictures(route, devHtml, buildHtml, accepted, triggered);
  const [devNorm, buildNorm] = normalizePair(devHtml, buildHtml, accepted, triggered);
  if (devNorm !== buildNorm) {
    differences.push(`${route}: DOM/head mismatch (${firstDiffSnippet(devNorm, buildNorm)})`);
  }
  return { route, differences, triggeredIds: [...triggered] };
}

export function compareOutputs({ devPages, buildPages, acceptedIds = RULE_IDS }) {
  for (const id of acceptedIds) {
    if (!RULE_IDS.includes(id)) throw new Error(`Unknown accepted difference ${id}`);
  }
  const accepted = new Set(acceptedIds);
  const triggered = new Set();
  const differences = [];
  const devMap = new Map(devPages.map((p) => [p.route, p.html]));
  const buildMap = new Map(buildPages.map((p) => [p.route, p.html]));
  for (const route of buildMap.keys()) {
    if (!devMap.has(route)) {
      if (route === '/' && accepted.has('DEV-DIFF-09')) triggered.add('DEV-DIFF-09');
      else differences.push(`${route}: missing in development output`);
    }
  }
  for (const route of devMap.keys()) {
    if (!buildMap.has(route)) {
      if ((route === '/admin' || route.startsWith('/admin/')) && accepted.has('DEV-DIFF-06')) triggered.add('DEV-DIFF-06');
      else differences.push(`${route}: missing in published build output`);
    }
  }
  let pageCount = 0;
  for (const [route, buildHtml] of buildMap.entries()) {
    if (!devMap.has(route)) continue;
    const devHtml = devMap.get(route);
    pageCount++;
    if (route === '/' && accepted.has('DEV-DIFF-09') && devHtml !== buildHtml) {
      triggered.add('DEV-DIFF-09');
      continue;
    }
    const result = comparePage({ route, devHtml, buildHtml, acceptedIds });
    differences.push(...result.differences);
    for (const id of result.triggeredIds) triggered.add(id);
  }
  for (const id of acceptedIds) {
    if (!triggered.has(id)) differences.push(`Accepted difference ${id} was never observed during comparison`);
  }
  return { pageCount, differences, triggeredIds: [...triggered] };
}

async function startStaticServer(browserDir) {
  const server = createServer(async (req, res) => {
    const reqPath = (req.url ?? '/').split('?')[0];
    const clean = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
    for (const filePath of [join(browserDir, clean), join(browserDir, clean, 'index.html')]) {
      try {
        const body = await readFile(filePath);
        res.writeHead(200, { 'Content-Type': MIME_TYPES[extname(filePath)] ?? 'application/octet-stream' });
        res.end(body);
        return;
      } catch {}
    }
    res.writeHead(404);
    res.end('Not found');
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return { server, url: `http://127.0.0.1:${server.address().port}` };
}

async function findFreePort() {
  for (;;) {
    const port = await new Promise((ok, fail) => {
      const s = createNetServer();
      s.listen(0, '127.0.0.1', () => {
        const p = s.address().port;
        s.close(() => ok(p));
      });
      s.on('error', fail);
    });
    if (!RESERVED_PORTS.has(port)) return port;
  }
}

async function startDevServer() {
  const port = await findFreePort();
  const child = spawn('npx', ['nx', 'run', 'ibid-website:serve', `--port=${port}`], { stdio: 'pipe' });
  const url = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 120; i++) {
    try {
      const res = await fetch(`${url}/pt`);
      if (res.ok) return { child, url };
    } catch {}
    await new Promise((ok) => setTimeout(ok, 500));
  }
  child.kill('SIGTERM');
  throw new Error(`Timed out waiting for dev server at ${url}`);
}

async function renderRoutes(browser, baseUrl, routes) {
  const page = await browser.newPage();
  const pages = [];
  for (const route of routes) {
    await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
    pages.push({ route, html: await page.content() });
  }
  await page.close();
  return pages;
}

async function main(argv) {
  const argOf = (flag, fallback) => {
    const idx = argv.indexOf(flag);
    return idx >= 0 && argv[idx + 1] ? argv[idx + 1] : fallback;
  };
  const browserDir = resolve(argOf('--browser-dir', 'dist/ibid-website/browser'));
  const readmePath = resolve(argOf('--readme', 'apps/ibid-website/README.md'));
  const acceptedIds = parseAcceptedDifferences(await readFile(readmePath, 'utf8')).map((e) => e.id);
  const { routes } = JSON.parse(await readFile(join(dirname(browserDir), 'prerendered-routes.json'), 'utf8'));
  const routeList = Object.keys(routes);
  const staticHost = await startStaticServer(browserDir);
  const devHost = argOf('--dev-url', '') ? { url: argOf('--dev-url', ''), child: null } : await startDevServer();
  const browser = await chromium.launch();
  try {
    const buildPages = await renderRoutes(browser, staticHost.url, routeList);
    const devPages = await renderRoutes(browser, devHost.url, routeList);
    const { pageCount, differences } = compareOutputs({ devPages, buildPages, acceptedIds });
    differences.forEach((d) => console.error(`DEV-DIFF error: ${d}`));
    console.log(`Dev-diff check: ${pageCount} pages compared, ${differences.length} differences`);
    if (differences.length > 0) process.exitCode = 1;
  } finally {
    await browser.close();
    staticHost.server.close();
    if (devHost.child) devHost.child.kill('SIGTERM');
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main(process.argv.slice(2));
}
