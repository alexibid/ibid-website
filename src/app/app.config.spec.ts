import { TestBed } from '@angular/core/testing';
import { provideContentAccess } from './app.content.providers';
import {
  provideContentAccess as provideDevelopmentContentAccess,
  provideContentRepositories
} from './app.content.providers.development';
import { CONTENT_READ_REPOSITORY } from './infrastructure/tokens/content-repository.token';
import { ADMIN_CONTENT_REPOSITORY } from './infrastructure/tokens/admin-content-repository.token';
import { StaticHtmlContentRepository } from './infrastructure/repositories/static-html-content.repository';
import { ApiContentRepository } from './infrastructure/repositories/api-content.repository';

describe('app content access providers', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('should give the public build only the static content reader and no editor repository', () => {
    TestBed.configureTestingModule({ providers: [provideContentAccess()] });

    expect(TestBed.inject(CONTENT_READ_REPOSITORY)).toBeInstanceOf(StaticHtmlContentRepository);
    expect(TestBed.inject(ADMIN_CONTENT_REPOSITORY, null)).toBeNull();
  });

  it('should give the development build the database-writing editor repository', () => {
    TestBed.configureTestingModule({ providers: [provideDevelopmentContentAccess()] });

    expect(TestBed.inject(CONTENT_READ_REPOSITORY)).toBeInstanceOf(ApiContentRepository);
    expect(TestBed.inject(ADMIN_CONTENT_REPOSITORY)).toBeInstanceOf(ApiContentRepository);
  });

  it('should keep the editor repository on the API when development reads static content', () => {
    TestBed.configureTestingModule({
      providers: [provideDevelopmentContentAccess(), provideContentRepositories('static')]
    });

    expect(TestBed.inject(CONTENT_READ_REPOSITORY)).toBeInstanceOf(StaticHtmlContentRepository);
    expect(TestBed.inject(ADMIN_CONTENT_REPOSITORY)).toBeInstanceOf(ApiContentRepository);
  });
});
