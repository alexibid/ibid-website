import { TransferState } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PageType } from '../../domain/models/page-type.enum';
import { CONTENT_READ_REPOSITORY } from '../../infrastructure/tokens/content-repository.token';
import { readTransferredSections } from '../state/page-sections.transfer';
import { ContactFacade } from './contact.facade';
import { STATIC_HTML_FIXTURES, createMockContentReadRepository } from '../../../mocks/static-html.mock';
import {
  createBrowserEnvironmentFake,
  provideBrowserFakes,
  provideServerPlatform
} from '../../../mocks/browser-fakes.mock';

const LANGUAGE = 'pt';

async function loadSections(platform: 'browser' | 'server'): Promise<readonly unknown[]> {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      ...provideBrowserFakes(createBrowserEnvironmentFake({ platform })),
      { provide: CONTENT_READ_REPOSITORY, useValue: createMockContentReadRepository() }
    ]
  });
  await TestBed.inject(ContactFacade).loadExitSections(LANGUAGE);
  return readTransferredSections(TestBed.inject(TransferState), PageType.Exit, LANGUAGE);
}

describe('ContactFacade on the server render', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('should hand the exit sections to the browser once, only when rendering on the server', async () => {
    expect(await loadSections('server')).toEqual(STATIC_HTML_FIXTURES.exitSections);
    TestBed.resetTestingModule();

    expect(await loadSections('browser')).toEqual([]);
  });

  it('should treat the form as online on the server render', () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideServerPlatform(),
        { provide: CONTENT_READ_REPOSITORY, useValue: createMockContentReadRepository() }
      ]
    });
    const facade = TestBed.inject(ContactFacade);

    expect(facade.isOnline()).toBe(true);
    expect('isBrowser' in facade).toBe(false);
  });
});
