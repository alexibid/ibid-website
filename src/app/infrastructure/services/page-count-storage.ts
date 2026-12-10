import { parseStoredPageCounts } from '../../domain/utils/stored-page-counts.utils';

const STORAGE_KEY_PREFIX = 'ibid-pages:';

export function readStoredPageCounts(cacheKey: string): Map<string, number> {
  try {
    return parseStoredPageCounts(JSON.parse(sessionStorage.getItem(`${STORAGE_KEY_PREFIX}${cacheKey}`) || 'null'));
  } catch {
    return new Map<string, number>();
  }
}

export function writeStoredPageCounts(cacheKey: string, counts: ReadonlyMap<string, number>): void {
  try {
    sessionStorage.setItem(`${STORAGE_KEY_PREFIX}${cacheKey}`, JSON.stringify(Object.fromEntries(counts)));
  } catch {}
}
