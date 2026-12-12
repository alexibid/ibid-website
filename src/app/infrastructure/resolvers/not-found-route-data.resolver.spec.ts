import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router } from '@angular/router';
import { NOT_FOUND_ROWS } from '../../../mocks/not-found.mock';
import { CONTENT_READ_REPOSITORY } from '../tokens/content-repository.token';
import { createMockContentReadRepository } from '../../../mocks/i18n.mock';
import { I18nService } from '../services/i18n.service';
import { NOT_FOUND_ROUTE_DATA } from './not-found-route-data.resolver';

function resolve(field: 'lang' | 'title', url: string): unknown {
  const route = new ActivatedRouteSnapshot();
  const state = TestBed.inject(Router).routerState.snapshot;
  state.url = url;
  return TestBed.runInInjectionContext(() => NOT_FOUND_ROUTE_DATA[field](route, state));
}

describe('NOT_FOUND_ROUTE_DATA', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: CONTENT_READ_REPOSITORY, useValue: createMockContentReadRepository() }]
    });
  });

  afterEach(() => {
    document.cookie = 'ibid-lang=; path=/; max-age=0';
    TestBed.resetTestingModule();
  });

  it.each(NOT_FOUND_ROWS)('should pick the language and the tab title of $label', ({ url, currentLang, lang, title }) => {
    TestBed.inject(I18nService).setLanguage(currentLang);

    expect(resolve('lang', url)).toBe(lang);
    expect(resolve('title', url)).toBe(title);
  });
});
