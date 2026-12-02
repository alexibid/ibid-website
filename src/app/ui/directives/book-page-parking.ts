import type { PictureSources } from '../../domain/utils/picture-source.utils';

type ParkedContent =
  | { readonly kind: 'children'; readonly nodes: DocumentFragment }
  | { readonly kind: 'image'; readonly src: string; readonly srcset: string };

interface InlineBox {
  readonly height: string;
  readonly boxSizing: string;
  readonly overflow: string;
}

interface Parked {
  readonly content: ParkedContent;
  readonly box: InlineBox;
}

interface Settling {
  readonly controller: AbortController;
  readonly box: InlineBox;
}

const parkedBlocks = new WeakMap<HTMLElement, Parked>();
const settlingBlocks = new WeakMap<HTMLElement, Settling>();

export function isParked(element: HTMLElement): boolean {
  return parkedBlocks.has(element);
}

export function parkedPictureSources(element: HTMLElement): readonly PictureSources[] {
  const content = parkedBlocks.get(element)?.content;
  if (content === undefined) return [];
  if (content.kind === 'image') return [{ src: content.src, srcset: content.srcset }];
  return Array.from(content.nodes.querySelectorAll('img')).map(image => ({
    src: image.getAttribute('src') ?? '',
    srcset: image.getAttribute('srcset') ?? ''
  }));
}

export function isParkable(element: HTMLElement): boolean {
  return canDetach(element) && element.getClientRects().length <= 1;
}

export function park(element: HTMLElement, height: number): void {
  if (!canDetach(element)) return;
  finishSettling(element);
  const box = readInlineBox(element);
  const content = detachContent(element);
  parkedBlocks.set(element, { content, box });
  element.style.boxSizing = 'border-box';
  element.style.overflow = 'hidden';
  element.style.height = `${height}px`;
}

export function unpark(element: HTMLElement): void {
  const parked = parkedBlocks.get(element);
  if (parked === undefined) return;
  parkedBlocks.delete(element);
  attachContent(element, parked.content);
  holdHeightUntilImagesSettle(element, parked.box);
}

export function release(element: HTMLElement): void {
  unpark(element);
  finishSettling(element);
}

function canDetach(element: HTMLElement): boolean {
  if (parkedBlocks.has(element) || !element.isConnected) return false;
  if (element.id !== '' || element.querySelector('[id]') !== null) return false;
  return element instanceof HTMLImageElement || element.childNodes.length > 0;
}

export function whenImagesSettled(
  images: readonly HTMLImageElement[],
  signal: AbortSignal
): Promise<void> {
  const pending = images.filter(image => !image.complete);
  return Promise.all(pending.map(image => whenImageSettled(image, signal))).then(() => undefined);
}

function whenImageSettled(image: HTMLImageElement, signal: AbortSignal): Promise<void> {
  return new Promise(resolve => {
    const settle = (): void => resolve();
    image.addEventListener('load', settle, { once: true, signal });
    image.addEventListener('error', settle, { once: true, signal });
    signal.addEventListener('abort', settle, { once: true });
  });
}

function readInlineBox(element: HTMLElement): InlineBox {
  const { height, boxSizing, overflow } = element.style;
  return { height, boxSizing, overflow };
}

function writeInlineBox(element: HTMLElement, box: InlineBox): void {
  element.style.height = box.height;
  element.style.boxSizing = box.boxSizing;
  element.style.overflow = box.overflow;
}

function detachContent(element: HTMLElement): ParkedContent {
  if (element instanceof HTMLImageElement) return detachImage(element);
  const nodes = document.createDocumentFragment();
  nodes.append(...Array.from(element.childNodes));
  return { kind: 'children', nodes };
}

function detachImage(image: HTMLImageElement): ParkedContent {
  const content: ParkedContent = {
    kind: 'image', src: image.getAttribute('src') ?? '', srcset: image.getAttribute('srcset') ?? ''
  };
  image.removeAttribute('srcset');
  image.removeAttribute('src');
  return content;
}

function attachContent(element: HTMLElement, content: ParkedContent): void {
  if (content.kind === 'children') return element.replaceChildren(content.nodes);
  if (!(element instanceof HTMLImageElement)) return;
  if (content.srcset !== '') element.setAttribute('srcset', content.srcset);
  if (content.src !== '') element.setAttribute('src', content.src);
}

function holdHeightUntilImagesSettle(element: HTMLElement, box: InlineBox): void {
  const controller = new AbortController();
  settlingBlocks.set(element, { controller, box });
  const images = element instanceof HTMLImageElement
    ? [element]
    : Array.from(element.querySelectorAll('img'));
  void whenImagesSettled(images, controller.signal).then(() => {
    if (!controller.signal.aborted) finishSettling(element);
  });
}

function finishSettling(element: HTMLElement): void {
  const settling = settlingBlocks.get(element);
  if (settling === undefined) return;
  settlingBlocks.delete(element);
  settling.controller.abort();
  if (!parkedBlocks.has(element)) writeInlineBox(element, settling.box);
}
