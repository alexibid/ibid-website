import type { Locator } from '@playwright/test';

export interface LayoutRect {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
}

export interface RenderedElementMetrics extends LayoutRect {
  readonly scrollWidth: number;
  readonly clientWidth: number;
  readonly scrollHeight: number;
  readonly clientHeight: number;
  readonly lineHeight: number;
  readonly lineCount: number;
  readonly clientRectCount: number;
}

export interface ResolvedElementStyle {
  readonly backgroundColor: string;
  readonly borderColor: string;
  readonly color: string;
  readonly outlineStyle: string;
  readonly outlineWidth: string;
  readonly outlineColor: string;
  readonly boxShadow: string;
  readonly cursor: string;
  readonly transform: string;
  readonly transitionDuration: string;
}

export interface ContactSectionBounds {
  readonly isDesktop: boolean;
  readonly columnWidth: number;
  readonly host: LayoutRect;
  readonly section: LayoutRect;
  readonly form: LayoutRect;
  readonly columns: readonly Pick<LayoutRect, 'top' | 'right' | 'bottom' | 'left'>[];
}

export async function readRenderedMetrics(target: Locator): Promise<RenderedElementMetrics> {
  return target.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const style = window.getComputedStyle(element);
    const range = document.createRange();
    range.selectNodeContents(element);
    const textRects = Array.from(range.getClientRects()).filter((item) => item.width > 0 && item.height > 0);
    return {
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom,
      left: rect.left,
      width: rect.width,
      height: rect.height,
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
      scrollHeight: element.scrollHeight,
      clientHeight: element.clientHeight,
      lineHeight: parseFloat(style.lineHeight) || rect.height,
      lineCount: new Set(textRects.map((item) => Math.round(item.top))).size,
      clientRectCount: element.getClientRects().length
    };
  });
}

export async function readResolvedStyle(target: Locator): Promise<ResolvedElementStyle> {
  return target.evaluate((element) => {
    const s = window.getComputedStyle(element);
    return {
      backgroundColor: s.backgroundColor,
      borderColor: s.borderColor,
      color: s.color,
      outlineStyle: s.outlineStyle,
      outlineWidth: s.outlineWidth,
      outlineColor: s.outlineColor,
      boxShadow: s.boxShadow,
      cursor: s.cursor,
      transform: s.transform,
      transitionDuration: s.transitionDuration
    };
  });
}

export async function readSectionBounds(
  host: Locator,
  section: Locator,
  form: Locator
): Promise<ContactSectionBounds> {
  const [hostLayout, sectionRect, formRect] = await Promise.all([
    host.evaluate((hostEl) => {
      const r = hostEl.getBoundingClientRect();
      const style = window.getComputedStyle(hostEl);
      return {
        rect: { top: r.top, right: r.right, bottom: r.bottom, left: r.left, width: r.width, height: r.height },
        padLeft: parseFloat(style.paddingLeft) || 0,
        padRight: parseFloat(style.paddingRight) || 0,
        padTop: parseFloat(style.paddingTop) || 0,
        padBottom: parseFloat(style.paddingBottom) || 0,
        colGap: parseFloat(style.columnGap) || 0,
        isDesktop: window.innerWidth >= 768
      };
    }),
    section.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top, right: r.right, bottom: r.bottom, left: r.left, width: r.width, height: r.height };
    }),
    form.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top, right: r.right, bottom: r.bottom, left: r.left, width: r.width, height: r.height };
    })
  ]);
  const { rect: hostRect, padLeft, padRight, padTop, padBottom, colGap, isDesktop } = hostLayout;
  const columnWidth = isDesktop
    ? (hostRect.width - padLeft - padRight - colGap) / 2
    : hostRect.width - padLeft - padRight;
  const [colTop, colBottom, firstLeft] = [hostRect.top + padTop, hostRect.bottom - padBottom, hostRect.left + padLeft];
  const columns = isDesktop
    ? [
        { left: firstLeft, right: firstLeft + columnWidth, top: colTop, bottom: colBottom },
        { left: firstLeft + columnWidth + colGap, right: firstLeft + 2 * columnWidth + colGap, top: colTop, bottom: colBottom }
      ]
    : [{ left: firstLeft, right: firstLeft + columnWidth, top: colTop, bottom: colBottom }];
  return {
    isDesktop,
    columnWidth,
    host: hostRect,
    section: sectionRect,
    form: formRect,
    columns
  };
}
