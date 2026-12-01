import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { attributeOf, readBuiltPages, tagsOf, textOf } from './built-pages.mjs';

const SHARE_IMAGE_SIZE = '1200x630';
const MAXIMUM_TITLE = 70;
const MAXIMUM_DESCRIPTION = 160;
const DEFAULT_ALTERNATE = 'x-default';
const JPEG_FRAME_MARKERS = new Set([0xc0, 0xc1, 0xc2]);

function headOf(page) {
  const links = tagsOf(page.html, 'link');
  const metas = tagsOf(page.html, 'meta');
  const meta = (key, value) => attributeOf(metas.find((tag) => attributeOf(tag, key) === value) ?? '', 'content');
  return {
    route: page.route,
    title: textOf(page.html, 'title')[0] ?? '',
    description: meta('name', 'description'),
    image: meta('property', 'og:image'),
    headings: textOf(page.html, 'h1').length,
    canonical: attributeOf(links.find((tag) => attributeOf(tag, 'rel') === 'canonical') ?? '', 'href'),
    alternates: links
      .filter((tag) => attributeOf(tag, 'rel') === 'alternate' && attributeOf(tag, 'hreflang'))
      .map((tag) => ({ language: attributeOf(tag, 'hreflang'), address: attributeOf(tag, 'href') }))
  };
}

function duplicatesOf(heads, field) {
  const routes = Map.groupBy(heads, (head) => head[field]);
  return [...routes.values()]
    .filter((group) => group.length > 1)
    .flatMap((group) => group.map((head) => `${head.route}: ${field} is the same on ${group.length} pages`));
}

function textFindings(head) {
  return ['title', 'description'].filter((field) => !head[field]).map((field) => `${head.route}: ${field} is missing`);
}

function addressFindings(head, byAddress) {
  const addresses = head.alternates.map((alternate) => alternate.address);
  const findings = [];
  if (!head.canonical || new URL(head.canonical).pathname !== head.route) findings.push('canonical does not match');
  if (new Set(addresses).size !== addresses.length) findings.push('an alternate address is listed twice');
  const isOneWay = head.alternates
    .filter((alternate) => alternate.language !== DEFAULT_ALTERNATE)
    .some((alternate) => !byAddress.get(alternate.address)?.alternates.some((back) => back.address === head.canonical));
  if (isOneWay) findings.push('alternates are not reciprocal');
  if (head.headings !== 1) findings.push(`expected one main heading, found ${head.headings}`);
  return findings.map((finding) => `${head.route}: ${finding}`);
}

function jpegSizeOf(content) {
  let offset = 2;
  while (offset + 9 < content.length) {
    if (JPEG_FRAME_MARKERS.has(content[offset + 1])) {
      return `${content.readUInt16BE(offset + 7)}x${content.readUInt16BE(offset + 5)}`;
    }
    offset += 2 + content.readUInt16BE(offset + 2);
  }
  return 'unknown';
}

async function imageFindings(head, browserDirectory) {
  if (!head.image) return [`${head.route}: share image is missing`];
  const path = new URL(head.image).pathname;
  if (path.endsWith('.svg')) return [`${head.route}: share image is SVG`];
  try {
    const size = jpegSizeOf(await readFile(join(browserDirectory, path)));
    return size === SHARE_IMAGE_SIZE ? [] : [`${head.route}: share image is ${size}, not ${SHARE_IMAGE_SIZE}`];
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return [`${head.route}: share image ${path} does not exist`];
  }
}

async function sitemapFindings(heads, browserDirectory) {
  const sitemap = await readFile(join(browserDirectory, 'sitemap.xml'), 'utf8');
  const listed = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  const built = heads.map((head) => head.canonical);
  return [
    ...built.filter((address) => !listed.includes(address)).map((address) => `${address}: not in the sitemap`),
    ...listed.filter((address) => !built.includes(address)).map((address) => `${address}: in the sitemap, not built`)
  ];
}

function warningsOf(head) {
  const warnings = [];
  if (head.title.length > MAXIMUM_TITLE) warnings.push(`${head.route}: long title (${head.title.length})`);
  if (head.description.length > MAXIMUM_DESCRIPTION) warnings.push(`${head.route}: long description`);
  return warnings;
}

export async function seoReportOf(browserDirectory) {
  const pages = await readBuiltPages(browserDirectory, join(dirname(browserDirectory), 'prerendered-routes.json'));
  const heads = pages.filter((page) => page.route !== '/').map(headOf);
  const byAddress = new Map(heads.map((head) => [head.canonical, head]));
  const images = await Promise.all(heads.map((head) => imageFindings(head, browserDirectory)));
  const errors = [
    ...heads.flatMap((head) => [...textFindings(head), ...addressFindings(head, byAddress)]),
    ...duplicatesOf(heads, 'title'),
    ...duplicatesOf(heads, 'description'),
    ...images.flat(),
    ...(await sitemapFindings(heads, browserDirectory))
  ];
  return { pageCount: heads.length, errors, warnings: heads.flatMap(warningsOf) };
}

async function main(browserDirectory) {
  const { pageCount, errors, warnings } = await seoReportOf(browserDirectory);
  warnings.forEach((warning) => console.warn(`SEO warning ${warning}`));
  errors.forEach((error) => console.error(`SEO error ${error}`));
  console.log(`SEO check: ${pageCount} pages, ${errors.length} errors`);
  if (errors.length > 0) process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main(process.argv[2] ?? 'dist/ibid-website/browser');
}
