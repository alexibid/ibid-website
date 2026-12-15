import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const LAYOUT_STYLES_PATH = join(
  process.cwd(),
  'apps/ibid-website/src/app/ui/layouts/frontoffice-layout/frontoffice-layout.scss'
);

export const SMALL_SCREEN_QUERY = '@media (max-width: 375.98px)';

export function splitAtSmallScreenQuery(): { readonly outside: string; readonly inside: string } {
  const styles = readFileSync(LAYOUT_STYLES_PATH, 'utf8');
  const start = styles.indexOf(SMALL_SCREEN_QUERY);
  if (start < 0) throw new Error('The small screen media query is missing.');
  const end = styles.indexOf('}', start);
  return {
    outside: styles.slice(0, start) + styles.slice(end),
    inside: styles.slice(start, end)
  };
}
