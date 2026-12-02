import { resolve } from 'node:path';
import { compile } from 'sass';
import type {} from 'vite';
import { vi } from 'vitest';
import { type ParsedElement, parseHtmlElements } from './html-parse.mock';

const PROJECT = 'apps/ibid-website';

interface RouteChunks {
  readonly entry: string;
  readonly routes: readonly { readonly path: string; readonly name: string; readonly imports: readonly string[] }[];
}

interface RoutePreloadTool {
  readonly routePreloadsOf: (html: string, chunks: RouteChunks) => { readonly body: string; readonly links: string };
}

async function preloadedPage(): Promise<readonly ParsedElement[]> {
  const tool = await vi.importActual<RoutePreloadTool>(resolve('tools/static-css/route-preloads.mjs'));
  const html =
    '<html><head><link rel="modulepreload" href="chunk-shared.js"></head>' +
    '<body><website-home></website-home><script src="main-abc.js" type="module"></script></body></html>';
  const { body, links } = tool.routePreloadsOf(html, {
    entry: 'main-abc.js',
    routes: [{ path: 'chunk-home.js', name: 'Home', imports: ['chunk-part.js'] }]
  });
  return parseHtmlElements(body.replace('</body>', `${links}</body>`));
}

function figureDisplays(): readonly string[] {
  const css = compile(`${PROJECT}/src/styles/components/_cms-figure.scss`).css;
  const emptyHidden = /\.media-slot:empty\s*\{[^}]*display:\s*none/.test(css);
  const slotHidden = /\.media-slot\s*\{[^}]*display:\s*none/.test(css);
  return [emptyHidden ? 'none' : 'block', slotHidden ? 'none' : 'block'];
}

export const DELIVERY_FILES = {
  preloadedPage,
  figureDisplays
};
