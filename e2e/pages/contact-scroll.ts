import type { Locator } from '@playwright/test';

export interface ScrollToCall {
  readonly left?: number;
  readonly top?: number;
  readonly behavior?: string;
}

export interface ContactScrollState {
  readonly documentScrollBehavior: string;
  readonly bookPagesScrollBehavior: string;
  readonly hostScrollBehavior: string;
  readonly bannerScrollBehavior: string;
  readonly hostScrollLeft: number;
  readonly hostClientWidth: number;
  readonly hostScrollWidth: number;
  readonly scrollToCalls: readonly ScrollToCall[];
}

export async function offsetHostScrollWithProbe(form: Locator): Promise<number> {
  const host = form.page().locator('website-exit').filter({ has: form });
  return host.evaluate((hostElement) => {
    const calls: ScrollToCall[] = [];
    Reflect.set(hostElement, '__contactScrollToCalls', calls);
    const originalScrollTo = hostElement.scrollTo.bind(hostElement);
    hostElement.scrollTo = (optionsOrX?: ScrollToOptions | number, y?: number): void => {
      if (typeof optionsOrX === 'number') {
        calls.push({ left: optionsOrX, top: y });
        originalScrollTo(optionsOrX, y ?? 0);
        return;
      }
      calls.push({
        left: optionsOrX?.left,
        top: optionsOrX?.top,
        behavior: optionsOrX?.behavior
      });
      originalScrollTo(optionsOrX);
    };
    const maxScroll = Math.max(0, hostElement.scrollWidth - hostElement.clientWidth);
    hostElement.scrollLeft = Math.min(hostElement.clientWidth, maxScroll);
    return hostElement.scrollLeft;
  });
}

export async function readScrollState(form: Locator, banner: Locator): Promise<ContactScrollState> {
  const host = form.page().locator('website-exit').filter({ has: form });
  const bookPages = form.page().locator('.book-pages').filter({ has: form });
  const [bannerScrollBehavior, bookPagesScrollBehavior, hostState] = await Promise.all([
    banner.evaluate((element) => window.getComputedStyle(element).scrollBehavior),
    bookPages.evaluate((element) => window.getComputedStyle(element).scrollBehavior),
    host.evaluate((hostElement) => {
      const rawCalls: unknown = Reflect.get(hostElement, '__contactScrollToCalls');
      const scrollToCalls: ScrollToCall[] = [];
      if (Array.isArray(rawCalls)) {
        for (const entry of rawCalls) {
          if (typeof entry === 'object' && entry !== null) {
            const left = Reflect.get(entry, 'left');
            const top = Reflect.get(entry, 'top');
            const behavior = Reflect.get(entry, 'behavior');
            scrollToCalls.push({
              left: typeof left === 'number' ? left : undefined,
              top: typeof top === 'number' ? top : undefined,
              behavior: typeof behavior === 'string' ? behavior : undefined
            });
          }
        }
      }
      return {
        documentScrollBehavior: window.getComputedStyle(document.documentElement).scrollBehavior,
        hostScrollBehavior: window.getComputedStyle(hostElement).scrollBehavior,
        hostScrollLeft: hostElement.scrollLeft,
        hostClientWidth: hostElement.clientWidth,
        hostScrollWidth: hostElement.scrollWidth,
        scrollToCalls
      };
    })
  ]);
  return {
    ...hostState,
    bookPagesScrollBehavior,
    bannerScrollBehavior
  };
}
