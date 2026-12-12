export function needsBlankPage(columns: number, isDesktop: boolean): boolean {
  return isDesktop && columns % 2 !== 0;
}

export function evenedColumns(columns: number, isDesktop: boolean): number {
  return columns + (needsBlankPage(columns, isDesktop) ? 1 : 0);
}

export function columnsWithoutBlank(columns: number, hasBlankPage: boolean): number {
  return hasBlankPage ? columns - 1 : columns;
}

export function isBlankPageOutOfBalance(totalCols: number, hasBlankPage: boolean, isDesktop: boolean): boolean {
  return isDesktop && needsBlankPage(columnsWithoutBlank(totalCols, hasBlankPage), true) !== hasBlankPage;
}

export function lastSpreadPageOf(total: number, isDesktop: boolean): number {
  return Math.max(1, isDesktop && total % 2 === 0 ? total - 1 : total);
}
