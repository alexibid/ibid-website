import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { environment } from '../environments/environment';
import { errorInterceptor } from './infrastructure/interceptors/error.interceptor';
import { CONTENT_READ_REPOSITORY } from './infrastructure/tokens/content-repository.token';
import { ADMIN_CONTENT_REPOSITORY } from './infrastructure/tokens/admin-content-repository.token';
import { StaticHtmlContentRepository } from './infrastructure/repositories/static-html-content.repository';
import { ApiContentRepository } from './infrastructure/repositories/api-content.repository';

export type ContentMode = 'static' | 'api';

export function provideContentRepositories(mode: ContentMode): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: CONTENT_READ_REPOSITORY,
      useClass: mode === 'static' ? StaticHtmlContentRepository : ApiContentRepository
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
