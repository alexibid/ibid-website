export type LineFontSpec = { readonly size: number; readonly weight: number; readonly family: string; readonly serif: string };
type LineWrapState = { lineCount: number; lineWidth: number; spaceWidth: number };

const wordWidthCache = new Map<string, number>();
let textCanvasContext: CanvasRenderingContext2D | null | undefined;

function measureTokenWidth(token: string, font: string, fontSize: number): number {
  const cacheKey = `${font}\0${token}`;
  const cachedWidth = wordWidthCache.get(cacheKey);
  if (cachedWidth !== undefined) return cachedWidth;
  if (textCanvasContext === undefined) textCanvasContext = document.createElement('canvas').getContext('2d');
  if (!textCanvasContext) return token.length * fontSize * 0.48;
  textCanvasContext.font = font;
  const width = textCanvasContext.measureText(token).width;
  wordWidthCache.set(cacheKey, width);
  return width;
}

function wrapTextTokens(
  text: string,
  font: string,
  context: { readonly maxWidth: number; readonly fontSize: number; readonly state: LineWrapState }
): void {
  const { maxWidth, fontSize, state } = context;
  for (const part of text.replace(/\s+/g, ' ').split(/(\s+|(?<=[-–—/]))/)) {
    if (!part) continue;
    if (part === ' ') {
      if (state.lineWidth > 0) state.spaceWidth = measureTokenWidth(' ', font, fontSize);
      continue;
    }
    const tokenWidth = measureTokenWidth(part, font, fontSize);
    if (state.lineWidth > 0 && state.lineWidth + state.spaceWidth + tokenWidth > maxWidth + 0.25) {
      state.lineCount += 1;
      state.lineWidth = tokenWidth;
      state.spaceWidth = 0;
    } else {
      state.lineWidth += state.spaceWidth + tokenWidth;
      state.spaceWidth = 0;
    }
  }
}

function walkFormattedText(
  node: Node,
  style: { readonly weight: number; readonly italic: boolean },
  context: { readonly maxWidth: number; readonly spec: LineFontSpec; readonly state: LineWrapState }
): void {
  const { spec, state } = context;
  if (node.nodeType === Node.TEXT_NODE && node.textContent) {
    const fontStyle = style.italic ? 'italic ' : '';
    const fontFamily = style.italic ? spec.serif : spec.family;
    const font = `${fontStyle}${style.weight} ${spec.size}px ${fontFamily}`;
    wrapTextTokens(node.textContent, font, { maxWidth: context.maxWidth, fontSize: spec.size, state });
  } else if (node instanceof Element && node.tagName === 'BR') {
    state.lineCount += 1;
    state.lineWidth = 0;
    state.spaceWidth = 0;
  } else if (node instanceof Element) {
    const weight = node.tagName === 'STRONG' || node.tagName === 'B' ? 700 : style.weight;
    const italic = style.italic || node.tagName === 'EM' || node.tagName === 'I';
    node.childNodes.forEach(child => walkFormattedText(child, { weight, italic }, context));
  }
}

export function measureTextLines(source: Node | string, maxWidth: number, spec: LineFontSpec): number {
  const state: LineWrapState = { lineCount: 1, lineWidth: 0, spaceWidth: 0 };
  if (typeof source === 'string') {
    const font = `italic ${spec.weight} ${spec.size}px ${spec.family}`;
    wrapTextTokens(source, font, { maxWidth, fontSize: spec.size, state });
    return state.lineCount;
  }
  walkFormattedText(source, { weight: spec.weight, italic: false }, { maxWidth, spec, state });
  return state.lineCount;
}
