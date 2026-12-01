import { resolve } from 'node:path';
import { compile } from 'sass';
import type {} from 'vite';
import { vi } from 'vitest';

const PROJECT = 'apps/ibid-website';

interface RouteChunks {
  readonly entry: string;
  readonly routes: readonly { readonly path: string; readonly name: string; readonly imports: readonly string[] }[];
}

interface RoutePreloadTool {
  readonly routePreloadsOf: (html: string, chunks: RouteChunks) => { readonly body: string; readonly links: string };
}

async function preloadedPage(): Promise<Document> {
  const tool = await vi.importActual<RoutePreloadTool>(resolve('tools/static-css/route-preloads.mjs'));
  const html =
    '<html><head><link rel="modulepreload" href="chunk-shared.js"></head>' +
    '<body><website-home></website-home><script src="main-abc.js" type="module"></script></body></html>';
  const { body, links } = tool.routePreloadsOf(html, {
    entry: 'main-abc.js',
    routes: [{ path: 'chunk-home.js', name: 'Home', imports: ['chunk-part.js'] }]
  });
  return new DOMParser().parseFromString(body.replace('</body>', `${links}</body>`), 'text/html');
}

function figureDisplays(): readonly string[] {
  const style = document.createElement('style');
  style.textContent = compile(`${PROJECT}/src/styles/components/_cms-figure.scss`).css;
  const host = document.createElement('div');
  host.innerHTML = '<figure class="media-slot"></figure><figure class="media-slot"><img alt=""></figure>';
  document.body.append(style, host);
  const displays = Array.from(host.querySelectorAll('figure'), (figure) => getComputedStyle(figure).display);
  style.remove();
  host.remove();
  return displays;
}

export const DELIVERY_FILES = {
  preloadedPage,
  figureDisplays
};
