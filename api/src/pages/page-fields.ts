import { isRecord } from '../common/type-guards.util';
import type { StaticPageMetadata } from '../static-export/static-export.types';

export function toPageFields(row: Record<string, unknown>): StaticPageMetadata {
  const location = typeof row['location'] === 'string' ? row['location'] : undefined;
  const metadata = isRecord(row['metadata']) ? row['metadata'] : undefined;
  const hiddenFromNav = row['hiddenFromNav'] === true || row['hidden_from_nav'] === true;
  return {
    id: typeof row['id'] === 'string' ? row['id'] : '',
    title: typeof row['title'] === 'string' ? row['title'] : '',
    type: typeof row['type'] === 'string' ? row['type'] : '',
    lang: typeof row['lang'] === 'string' ? row['lang'] : '',
    ...(location !== undefined ? { location } : {}),
    ...(hiddenFromNav ? { hiddenFromNav } : {}),
    ...(metadata !== undefined ? { metadata } : {}),
  };
}
