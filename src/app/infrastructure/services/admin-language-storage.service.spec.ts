import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AdminLanguageStorageService } from './admin-language-storage.service';

function createService(platform: 'browser' | 'server'): AdminLanguageStorageService {
  TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: platform }] });
  return TestBed.inject(AdminLanguageStorageService);
}

describe('AdminLanguageStorageService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('should persist and restore the last admin language in localStorage on the browser', () => {
    const service = createService('browser');

    expect(service.read()).toBe('');

    service.write('pt');

    expect(localStorage.getItem('lastAdminLang')).toBe('pt');
    expect(service.read()).toBe('pt');
  });

  it('should return an empty string and avoid throwing when localStorage is unavailable', () => {
    const service = createService('browser');
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage disabled');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage disabled');
    });

    expect(() => service.write('pt')).not.toThrow();
    expect(service.read()).toBe('');
  });

  it('should return an empty string without touching localStorage on the server', () => {
    const getItemSpy = vi.spyOn(Storage.prototype, 'getItem');
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    const service = createService('server');

    service.write('pt');

    expect(service.read()).toBe('');
    expect(getItemSpy).not.toHaveBeenCalled();
    expect(setItemSpy).not.toHaveBeenCalled();
  });
});
