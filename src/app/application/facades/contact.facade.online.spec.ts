import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ANTI_SPAM_TOKEN_PORT } from '../../infrastructure/tokens/contact.tokens';
import { CONTENT_READ_REPOSITORY } from '../../infrastructure/tokens/content-repository.token';
import { FETCH } from '../../infrastructure/http/fetch.token';
import { ContactStore } from '../state/contact.store';
import { ContactFacade } from './contact.facade';
import { CONTACT_FORM_FIXTURES, createMockContentReadRepository } from '../../../mocks/static-html.mock';
import { CONTACT_HTTP_FIXTURES } from '../../../mocks/contact-form.mock';
import { createFetchStub } from '../../../mocks/fetch-stub.mock';
import { createBrowserEnvironmentFake, provideBrowserFakes } from '../../../mocks/browser-fakes.mock';

const { contactEndpoint, successBody, flushMicrotasks, antiSpam } = CONTACT_HTTP_FIXTURES;

function startContact(online: boolean) {
  const environment = createBrowserEnvironmentFake({ online });
  const http = createFetchStub();
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      ...provideBrowserFakes(environment),
      { provide: FETCH, useValue: http.fetch },
      { provide: CONTENT_READ_REPOSITORY, useValue: createMockContentReadRepository() },
      { provide: ANTI_SPAM_TOKEN_PORT, useValue: antiSpam.createMockPort(antiSpam.tokens) }
    ]
  });
  const facade = TestBed.inject(ContactFacade);
  facade.updateField('name', CONTACT_FORM_FIXTURES.validName);
  facade.updateField('email', CONTACT_FORM_FIXTURES.validEmail);
  facade.updateField('message', CONTACT_FORM_FIXTURES.validMessage);
  return { environment, http, facade };
}

describe('ContactFacade connection', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('should show the offline banner on submit, clear it when the connection returns, and send the next submit', async () => {
    const { environment, http, facade } = startContact(false);

    expect(await facade.submit()).toBe(false);
    expect(facade.submitStatus()).toBe('error');
    expect(facade.submissionErrorCode()).toBe('offline');
    http.expectNone(contactEndpoint);

    environment.setOnline(true);
    expect(facade.isOnline()).toBe(true);
    expect(facade.submitStatus()).toBe('idle');
    expect(facade.errorMessage()).toBe('');

    const sending = facade.submit();
    await flushMicrotasks();
    http.expectOne(contactEndpoint).flush(successBody);
    expect(await sending).toBe(true);
  });

  it('should leave a network error on screen when the connection returns', () => {
    const { environment, facade } = startContact(true);
    TestBed.inject(ContactStore).markFailed('network');

    environment.setOnline(false);
    environment.setOnline(true);

    expect(facade.submissionErrorCode()).toBe('network');
    expect(facade.submitStatus()).toBe('error');
  });

  it('should send when the connection came back without an event, because it reads the connection at submit', async () => {
    const { environment, http, facade } = startContact(false);
    environment.isOnline.mockReturnValue(true);

    const sending = facade.submit();
    await flushMicrotasks();
    http.expectOne(contactEndpoint).flush(successBody);

    expect(await sending).toBe(true);
  });

  it('should call a send that fails while the connection is off an offline failure', async () => {
    const { environment, http, facade } = startContact(true);

    const sending = facade.submit();
    await flushMicrotasks();
    environment.isOnline.mockReturnValue(false);
    http.expectOne(contactEndpoint).error();

    expect(await sending).toBe(false);
    expect(facade.submissionErrorCode()).toBe('offline');
  });

  it('should follow the connection without a banner and stop listening once when destroyed', () => {
    const { environment, facade } = startContact(true);

    environment.setOnline(false);

    expect(facade.isOnline()).toBe(false);
    expect(facade.submitStatus()).toBe('idle');
    expect(environment.subscribeOnlineChange).toHaveBeenCalledTimes(1);

    TestBed.resetTestingModule();
    expect(environment.unsubscribeOnline).toHaveBeenCalledTimes(1);
  });
});
