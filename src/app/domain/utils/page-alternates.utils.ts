import { SITE_ORIGIN } from '../constants/site.ts';

export interface PageAlternate {
  readonly hreflang: string;
  readonly href: string;
}

export const DEFAULT_HREFLANG = 'x-default';

export function pageAlternatesOf(alternates: readonly PageAlternate[]): readonly PageAlternate[] {
  const seenLanguages = new Set<string>([DEFAULT_HREFLANG]);
  const seenAddresses = new Set<string>();
  const languageAlternates = alternates.filter((alternate) => {
    const isNew = !seenLanguages.has(alternate.hreflang) && !seenAddresses.has(alternate.href);
    seenLanguages.add(alternate.hreflang);
    seenAddresses.add(alternate.href);
    return isNew;
  });
  return languageAlternates.length === 0
    ? []
    : [...languageAlternates, { hreflang: DEFAULT_HREFLANG, href: `${SITE_ORIGIN}/` }];
}
