import { evenedColumns } from './page-balance.utils';

export type FlowBlock = { readonly marginTop: number; readonly height: number; readonly marginBottom: number; readonly keepWithNext?: boolean; readonly fullColumn?: boolean };

function measureKeepGroupHeight(blocks: readonly FlowBlock[], startIndex: number): number {
  let totalHeight = blocks[startIndex].height;
  for (let index = startIndex; blocks[index].keepWithNext && index + 1 < blocks.length && !blocks[index + 1].fullColumn; index++) {
    totalHeight += Math.max(blocks[index].marginBottom, blocks[index + 1].marginTop) + blocks[index + 1].height;
  }
  return totalHeight;
}

export function countColumnPages(
  blocks: readonly FlowBlock[],
  limits: { readonly columnHeight: number; readonly isDesktop: boolean }
): number {
  let [columnCount, usedHeight, previousMargin] = [1, 0, 0];
  for (let index = 0; index < blocks.length; index++) {
    const block = blocks[index];
    if (block.fullColumn) {
      columnCount += (usedHeight > 0 ? 1 : 0) + (index < blocks.length - 1 ? 1 : 0);
      [usedHeight, previousMargin] = [0, 0];
      continue;
    }
    if (usedHeight > 0 && usedHeight + Math.max(previousMargin, block.marginTop) + measureKeepGroupHeight(blocks, index) > limits.columnHeight + 0.25) {
      columnCount++;
      [usedHeight, previousMargin] = [0, 0];
    }
    usedHeight += (usedHeight === 0 ? 0 : Math.max(previousMargin, block.marginTop)) + block.height;
    previousMargin = block.marginBottom;
  }
  return evenedColumns(columnCount, limits.isDesktop);
}
