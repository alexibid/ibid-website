import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export async function readBuiltPages(browserDirectory, routesFile) {
  const { routes } = JSON.parse(await readFile(routesFile, 'utf8'));
  return Promise.all(
    Object.keys(routes).map(async (route) => ({
      route,
      html: await readFile(join(browserDirectory, route, 'index.html'), 'utf8')
    }))
  );
}

function decode(text) {
  return text.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

function withoutScripts(html) {
  return html.replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/gi, '');
}

export function tagsOf(html, name) {
  return withoutScripts(html).match(new RegExp(`<${name}\\b(?:[^>"']|"[^"]*"|'[^']*')*>`, 'gi')) ?? [];
}

export function attributeOf(tag, name) {
  return decode(tag.match(new RegExp(`\\s${name}="([^"]*)"`, 'i'))?.[1] ?? '');
}

export function textOf(html, name) {
  const pattern = new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, 'gi');
  return [...withoutScripts(html).matchAll(pattern)].map((match) => decode(match[1].replace(/<[^>]+>/g, ' ').trim()));
}
