function resolveTargetElement(target: EventTarget | null): Element | null {
  if (typeof Element !== 'undefined' && target instanceof Element) return target;
  if (typeof Node !== 'undefined' && target instanceof Node && target.parentElement) {
    return target.parentElement;
  }
  if (typeof document !== 'undefined') return document.activeElement;
  return null;
}

export function isEditableNavigationTarget(target: EventTarget | null): boolean {
  const element = resolveTargetElement(target);
  if (!element) return false;
  if (element.closest('input, textarea, select, [role="textbox"], [role="searchbox"], [role="combobox"]') !== null) return true;
  if (typeof HTMLElement !== 'undefined' && element instanceof HTMLElement && element.isContentEditable) {
    return true;
  }
  const editableHost = element.closest('[contenteditable]');
  return editableHost !== null && editableHost.getAttribute('contenteditable')?.toLowerCase() !== 'false';
}

export function isButtonSpaceActivation(event: KeyboardEvent): boolean {
  if (event.key !== ' ') return false;
  const element = resolveTargetElement(event.target);
  return element !== null && element.closest('button, [role="button"], a[href], summary') !== null;
}

export function isScrollableTextAreaTarget(target: EventTarget | null): boolean {
  const element = resolveTargetElement(target);
  if (!element) return false;
  const textarea = element.closest('textarea');
  if (typeof HTMLTextAreaElement === 'undefined' || !(textarea instanceof HTMLTextAreaElement)) {
    return false;
  }
  return textarea.scrollHeight > textarea.clientHeight;
}

const FORM_OR_DIALOG_SELECTOR = 'form, dialog, [role="dialog"], [role="alertdialog"], [aria-modal="true"]';

export function isInsideFormOrDialogTarget(target: EventTarget | null): boolean {
  const element = resolveTargetElement(target);
  return element !== null && element.closest(FORM_OR_DIALOG_SELECTOR) !== null;
}

export function ownsPageKeys(event: KeyboardEvent): boolean {
  return isEditableNavigationTarget(event.target)
    || isInsideFormOrDialogTarget(event.target)
    || isButtonSpaceActivation(event);
}

export function ownsPointerGesture(target: EventTarget | null): boolean {
  return isScrollableTextAreaTarget(target) || isInsideFormOrDialogTarget(target);
}

export function keyDirectionOf(key: string): number {
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(key)) return 1;
  if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(key)) return -1;
  return 0;
}

function columnStrideOf(host: HTMLElement, hostRectWidth: number, isDesktop: boolean): number {
  const style = getComputedStyle(host);
  const columnWidth = Number.parseFloat(style.columnWidth);
  const columnGap = Number.parseFloat(style.columnGap) || 0;
  if (Number.isFinite(columnWidth) && columnWidth > 0) return columnWidth + columnGap;
  const width = hostRectWidth > 0 ? hostRectWidth : host.clientWidth;
  return isDesktop ? width / 2 : width;
}

export function focusScrollTargetOf(
  host: HTMLElement,
  target: EventTarget | null,
  isDesktop: boolean
): number | null {
  if (!(target instanceof HTMLElement) || target === host) return null;
  const rects = Array.from(target.getClientRects());
  const hostWidth = host.clientWidth;
  if (rects.length === 0 || hostWidth <= 0) return null;
  const hostRect = host.getBoundingClientRect();
  const stride = columnStrideOf(host, hostRect.width, isDesktop);
  const paddingLeft = Number.parseFloat(getComputedStyle(host).paddingLeft) || 0;
  const origin = hostRect.left - host.scrollLeft + paddingLeft;
  const left = Math.min(...rects.map(rect => rect.left)) - origin;
  const columnIndex = Math.max(0, Math.floor((left + 1) / stride));
  const spreadStart = isDesktop ? columnIndex - (columnIndex % 2) : columnIndex;
  const maxScroll = Math.max(0, host.scrollWidth - hostWidth);
  return Math.min(maxScroll, spreadStart * stride);
}

export function snapFocusScrollTo(host: HTMLElement, targetScroll: number, onSnap: () => void): void {
  const align = (): void => {
    if (Math.abs(host.scrollLeft - targetScroll) > 1) host.scrollTo({ left: targetScroll, behavior: 'instant' });
    onSnap();
  };
  align();
  requestAnimationFrame(align);
}
