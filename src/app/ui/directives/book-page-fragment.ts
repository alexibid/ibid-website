import type { Navigation, Router } from '@angular/router';
import { isPageFragment } from '../../domain/utils/page-address.utils';

export function anchorOf(fragment: string | null): string {
  if (fragment === null || isPageFragment(fragment)) return '';
  return fragment;
}

function pathOf(router: Router, url: ReturnType<Router['parseUrl']> | undefined): string {
  return url ? router.serializeUrl(url).split(/[?#]/)[0] : '';
}

export function isFragmentOnlyNavigation(router: Router): boolean {
  if (typeof router.lastSuccessfulNavigation !== 'function') return false;
  const current = router.lastSuccessfulNavigation();
  const previous = current?.previousNavigation;
  if (!current || !previous) return false;
  return pathOf(router, current.finalUrl) === pathOf(router, previous.finalUrl);
}

export function carriedNavigationState(router: Router): Navigation['extras']['state'] {
  if (typeof router.lastSuccessfulNavigation !== 'function') return undefined;
  return router.lastSuccessfulNavigation()?.extras.state;
}
