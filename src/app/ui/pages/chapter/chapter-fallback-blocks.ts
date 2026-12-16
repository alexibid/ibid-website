import type { CmsRouteData } from '../../../domain/models/cms.interface';
import { markTallPictures } from '../../../domain/utils/picture-shape.utils';
import { HEADING_SCALE, type LayoutMetrics } from '../../../domain/models/book-layout.model';
import type { BookMeasurerPort, EstimateContext } from '../../../domain/ports/book-measurer.port';
import type { FlowBlock } from '../../../domain/utils/column-count.utils';
import { createImageBlocks } from './chapter-image-blocks';

type BlockContext = { readonly metrics: LayoutMetrics; readonly measurer: BookMeasurerPort };

function createHeadingBlock(element: Element, nextTagName: string, context: BlockContext): FlowBlock {
  const { metrics, measurer } = context;
  const isHeading2 = element.tagName === 'H2';
  const fontSize = (isHeading2 ? HEADING_SCALE.h2 : HEADING_SCALE.h3) * metrics.rootFontSize;
  const lines = measurer.measureTextLines(element, metrics.columnWidth, { size: fontSize, weight: 600, family: metrics.titleFont, serif: metrics.serifFont });
  const isNextHeading = nextTagName === 'H2' || nextTagName === 'H3';
  const marginBottom = nextTagName === 'P' ? 0 : isNextHeading ? metrics.headingGap : (isHeading2 ? 1 : 0.5) * metrics.rootFontSize;
  return { marginTop: (isHeading2 ? 1.5 : 1) * metrics.rootFontSize, height: lines * fontSize, marginBottom, keepWithNext: true };
}

function createParagraphBlock(element: Element, nextTagName: string, context: BlockContext): FlowBlock {
  const { metrics, measurer } = context;
  const hasOnlyStrong = element.children.length === 1 && element.children[0].tagName === 'STRONG';
  const isSubheading = hasOnlyStrong && (element.textContent ?? '').trim() === (element.children[0].textContent ?? '').trim();
  const isNextHeading = nextTagName === 'H2' || nextTagName === 'H3';
  const marginBottom = hasOnlyStrong ? 0.2 * metrics.rootFontSize : isNextHeading ? metrics.headingGap : 0.5 * metrics.rootFontSize;
  return { marginTop: 0, height: measurer.measureTextLines(element, metrics.columnWidth, metrics.bodyFont) * metrics.rootFontSize * metrics.lineHeight, marginBottom, keepWithNext: isSubheading };
}

function createListBlocks(element: Element, context: BlockContext): readonly FlowBlock[] {
  const { metrics, measurer } = context;
  return Array.from(element.children).flatMap(listItem => {
    const lineCount = measurer.measureTextLines(listItem, metrics.columnWidth, metrics.bodyFont);
    return Array.from({ length: lineCount }, (_, lineIndex) => ({
      marginTop: 0, height: metrics.rootFontSize * metrics.lineHeight, marginBottom: lineIndex === lineCount - 1 ? 0.75 * metrics.rootFontSize : 0
    }));
  });
}

function createTableBlocks(element: Element, context: BlockContext): readonly FlowBlock[] {
  const { metrics, measurer } = context;
  return Array.from(element.querySelectorAll('tr')).map(row => {
    const cells = Array.from(row.children);
    const cellWidth = Math.max(1, metrics.columnWidth / Math.max(1, cells.length));
    const lines = Math.max(1, ...cells.map(cell => measurer.measureTextLines(cell, cellWidth, metrics.bodyFont)));
    return { marginTop: 0, height: lines * metrics.rootFontSize * metrics.lineHeight + 4, marginBottom: 0 };
  });
}

export function buildFallbackBlocks(host: HTMLElement, page: CmsRouteData, options: EstimateContext): { readonly blocks: readonly FlowBlock[]; readonly columnHeight: number } {
  const { measurer } = options;
  const metrics = measurer.readLayoutMetrics(host, options);
  const context: BlockContext = { metrics, measurer };
  const titleLines = measurer.measureTextLines(page.title, metrics.columnWidth, metrics.titleFontSpec);
  const blocks: FlowBlock[] = [{ marginTop: 0, height: 14.4 + 2 * metrics.rootFontSize + titleLines * HEADING_SCALE.h1 * metrics.rootFontSize, marginBottom: metrics.rootFontSize, keepWithNext: true }];
  const elements = Array.from(new DOMParser().parseFromString(markTallPictures(page.content), 'text/html').body.children);
  for (let index = 0; index < elements.length; index++) {
    const [element, nextTagName] = [elements[index], elements[index + 1]?.tagName ?? ''];
    if (element.tagName === 'IMG') blocks.push(...createImageBlocks(element, metrics));
    else if (element.tagName === 'H2' || element.tagName === 'H3') blocks.push(createHeadingBlock(element, nextTagName, context));
    else if (element.tagName === 'P') blocks.push(createParagraphBlock(element, nextTagName, context));
    else if (element.tagName === 'UL' || element.tagName === 'OL') blocks.push(...createListBlocks(element, context));
    else if (element.tagName === 'TABLE') blocks.push(...createTableBlocks(element, context));
    else if (element.tagName === 'FIGURE' && blocks.length > 0) blocks[blocks.length - 1] = { ...blocks[blocks.length - 1], marginBottom: Math.max(blocks[blocks.length - 1].marginBottom, metrics.rootFontSize) };
  }
  return { blocks, columnHeight: metrics.columnHeight };
}
