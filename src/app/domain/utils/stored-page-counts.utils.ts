import { isRecord } from '../models/static-routes.model';

function isPositiveCount(count: unknown): count is number {
  return typeof count === 'number' && count > 0;
}

export function parseStoredPageCounts(raw: unknown): Map<string, number> {
  const counts = new Map<string, number>();
  if (!isRecord(raw)) return counts;
  Object.entries(raw).forEach(([slug, count]) => {
    if (isPositiveCount(count)) counts.set(slug, count);
  });
  return counts;
}
