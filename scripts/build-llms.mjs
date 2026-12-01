import { writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { attributeOf, readBuiltPages, tagsOf, textOf } from './built-pages.mjs';

const SITE_NAME = 'ibid.';
const SUMMARY_ROUTE = '/en';

function entryOf(page) {
  const meta = tagsOf(page.html, 'meta').find((tag) => attributeOf(tag, 'name') === 'description');
  const canonical = tagsOf(page.html, 'link').find((tag) => attributeOf(tag, 'rel') === 'canonical');
  return {
    route: page.route,
    language: page.route.split('/')[1],
    title: textOf(page.html, 'title')[0] ?? '',
    description: meta ? attributeOf(meta, 'content') : '',
    address: canonical ? attributeOf(canonical, 'href') : ''
  };
}

function sectionOf(language, entries) {
  const links = entries
    .filter((entry) => entry.language === language)
    .map((entry) => `- [${entry.title}](${entry.address}): ${entry.description}`);
  return `## ${language}\n\n${links.join('\n')}\n`;
}

export async function writeLlms(browserDirectory) {
  const pages = await readBuiltPages(browserDirectory, join(dirname(browserDirectory), 'prerendered-routes.json'));
  const entries = pages.filter((page) => page.route !== '/').map(entryOf).filter((entry) => entry.address);
  const summary = entries.find((entry) => entry.route === SUMMARY_ROUTE) ?? entries[0];
  const languages = [...new Set(entries.map((entry) => entry.language))].sort();
  const sections = languages.map((language) => sectionOf(language, entries)).join('\n');
  await writeFile(join(browserDirectory, 'llms.txt'), `# ${SITE_NAME}\n\n> ${summary.description}\n\n${sections}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await writeLlms(process.argv[2] ?? 'dist/ibid-website/browser');
}
