import { InjectionToken } from '@angular/core';

export const API_RENDERED_PAGES = new InjectionToken<boolean>('API_RENDERED_PAGES', {
  providedIn: 'root',
  factory: () => false
});
