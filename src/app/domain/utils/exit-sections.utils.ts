import type { CmsPage } from '../models/cms.interface';

const STRUCTURAL_ORDER = ['contact-form', 'about', 'back-cover'];
const UNKNOWN_LOCATION_ORDER = 99;

function orderOf(location: string | undefined): number {
  const index = location ? STRUCTURAL_ORDER.indexOf(location) : -1;
  return index !== -1 ? index : UNKNOWN_LOCATION_ORDER;
}

export function sortExitSections(records: readonly CmsPage[]): readonly CmsPage[] {
  return [...records].sort((a, b) => orderOf(a.metadata?.location) - orderOf(b.metadata?.location));
}
