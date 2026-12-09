import { isPlatformBrowser } from '@angular/common';
import {
  EnvironmentProviders,
  Injector,
  PLATFORM_ID,
  inject,
  makeEnvironmentProviders
} from '@angular/core';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { environment } from '../environments/environment';
import { errorInterceptor } from './infrastructure/interceptors/error.interceptor';
import { CONTENT_READ_REPOSITORY } from './infrastructure/tokens/content-repository.token';
import { ADMIN_CONTENT_REPOSITORY } from './infrastructure/tokens/admin-content-repository.token';
import { StaticHtmlContentRepository } from './infrastructure/repositories/static-html-content.repository';
import { ApiContentRepository } from './infrastructure/repositories/api-content.repository';
import { API_RENDERED_PAGES } from './infrastructure/tokens/api-rendered-pages.token';

function createRenderedApiContentRepository(): ApiContentRepository {
  const injector = Injector.create({
    parent: inject(Injector),
    providers: [
      { provide: API_RENDERED_PAGES, useValue: true },
      { provide: ApiContentRepository, useClass: ApiContentRepository, deps: [] }
    ]
  });
  return injector.get(ApiContentRepository);
}

export type ContentMode = 'static' | 'api';

function resolveContentMode(defaultMode: ContentMode): ContentMode {
  if (!isPlatformBrowser(inject(PLATFORM_ID))) {
    return defaultMode;
  }
  const override = window.sessionStorage.getItem('ibid-content-mode');
  return override === 'api' || override === 'static' ? override : defaultMode;
}

export function provideContentRepositories(mode: ContentMode): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: CONTENT_READ_REPOSITORY,
      useFactory: () =>
        resolveContentMode(mode) === 'api'
          ? createRenderedApiContentRepository()
          : inject(StaticHtmlContentRepository)
    },
    {
      provide: ADMIN_CONTENT_REPOSITORY,
      useClass: ApiContentRepository
    }
  ]);
}

export function provideContentAccess(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideHttpClient(withFetch(), withInterceptors([errorInterceptor])),
    provideContentRepositories(environment.contentMode)
  ]);
}
