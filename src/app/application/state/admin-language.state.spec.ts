import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ADMIN_LANGUAGE_STORAGE } from '../../infrastructure/tokens/admin-language-storage.token';
import { PageType } from '../../domain/models/page-type.enum';
import { createAdminLanguageStorageFake } from '../../../mocks/admin-language-storage.mock';
import { provideEmptyContentRepository } from '../../../mocks/content-repository.mock';
import { AdminLanguageState } from './admin-language.state';
import { NavigationState } from './navigation.state';

@Component({ selector: 'website-admin-route-stub', standalone: true, template: '' })
class AdminRouteStubComponent {}

function startWith(stored: string): {
  readonly storage: ReturnType<typeof createAdminLanguageStorageFake>;
  readonly router: Router;
  readonly admin: AdminLanguageState;
} {
  const storage = createAdminLanguageStorageFake(stored);
  TestBed.configureTestingModule({
    providers: [
      provideEmptyContentRepository(),
      { provide: ADMIN_LANGUAGE_STORAGE, useValue: storage },
      provideRouter([{ path: '**', component: AdminRouteStubComponent, data: { type: PageType.Chapter } }])
    ]
  });
  TestBed.inject(NavigationState);
  return { storage, router: TestBed.inject(Router), admin: TestBed.inject(AdminLanguageState) };
}

describe('AdminLanguageState', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('should save the language of an /admin/<lang> address once and use it', async () => {
    const { storage, router, admin } = startWith('');

    await router.navigateByUrl('/admin/pt/list');

    expect(storage.write).toHaveBeenCalledTimes(1);
    expect(storage.write).toHaveBeenCalledWith('pt');
    expect(admin.adminLang()).toBe('pt');
  });

  it('should read the action of an /admin/<action> address', async () => {
    const { router, admin } = startWith('');

    await router.navigateByUrl('/admin/update/page-1');

    expect(admin.adminAction()).toBe('update');
  });

  it('should restore the last saved language on an /admin address that names none', async () => {
    const { router, admin } = startWith('es');

    await router.navigateByUrl('/admin/list');

    expect(admin.adminLang()).toBe('es');
  });

  it('should keep the language empty when nothing was saved', async () => {
    const { router, admin } = startWith('');

    await router.navigateByUrl('/admin/list');

    expect(admin.adminLang()).toBeNull();
  });

  it('should reset the language on /admin without reading the storage', async () => {
    const { storage, router, admin } = startWith('es');
    await router.navigateByUrl('/admin/pt/list');
    storage.read.mockClear();

    await router.navigateByUrl('/admin');

    expect(admin.adminLang()).toBeNull();
    expect(admin.isAdmin()).toBe(true);
    expect(storage.read).not.toHaveBeenCalled();
  });

  it('should not touch the storage on a page of the book', async () => {
    const { storage, router, admin } = startWith('es');

    await router.navigateByUrl('/en/preface');

    expect(admin.isAdmin()).toBe(false);
    expect(storage.read).not.toHaveBeenCalled();
    expect(storage.write).not.toHaveBeenCalled();
  });
});
