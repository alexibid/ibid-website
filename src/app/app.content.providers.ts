import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import { CONTENT_READ_REPOSITORY } from './infrastructure/tokens/content-repository.token';
import { StaticHtmlContentRepository } from './infrastructure/repositories/static-html-content.repository';

export function provideContentAccess(): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: CONTENT_READ_REPOSITORY, useClass: StaticHtmlContentRepository }
  ]);
}
