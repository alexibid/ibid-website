import { vi } from 'vitest';
import { loadStaticCssTools } from './static-css-tools.mock';

export const SPLIT_STYLESHEETS = {
  desktopMedia: '(min-width: 768px)',
  files: [
    { bundle: 'layout', path: 'layout-0a1b2c3d.css', media: '' },
    { bundle: 'layout', path: 'layout-desktop-1b2c3d4e.css', media: '(min-width: 768px)' },
    { bundle: 'home', path: 'home-2c3d4e5f.css', media: '' }
  ]
};

type ApplyStyles = (link: HTMLLinkElement) => void;

function stubPhoneViewport(): void {
  const matchMedia = (query: string): { readonly matches: boolean } => ({ matches: query !== SPLIT_STYLESHEETS.desktopMedia });
  vi.stubGlobal('matchMedia', matchMedia);
  Object.defineProperty(document.defaultView, 'matchMedia', { configurable: true, value: matchMedia });
}

export async function mountSplitStylesheetsOnPhone() {
  const { buildHeadMarkup } = await loadStaticCssTools();
  const markup = buildHeadMarkup({ criticalCss: '', files: SPLIT_STYLESHEETS.files, fonts: [], images: [] });
  const head = new DOMParser().parseFromString(`<head>${markup}</head>`, 'text/html').head;
  const script = head.querySelector('script')?.textContent ?? '';
  const applyStyles: ApplyStyles = new Function(`${script}; return applyStyles;`)();
  const links = Array.from(head.querySelectorAll<HTMLLinkElement>(':scope > link[data-stylesheet]'), (link) =>
    document.head.appendChild(document.importNode(link))
  );
  stubPhoneViewport();
  return {
    load: (index: number): void => applyStyles(links[index]),
    media: (): readonly string[] => links.map((link) => link.media),
    dispose: (): void => {
      links.forEach((link) => link.remove());
      Reflect.deleteProperty(document.defaultView ?? {}, 'matchMedia');
      vi.unstubAllGlobals();
    }
  };
}
