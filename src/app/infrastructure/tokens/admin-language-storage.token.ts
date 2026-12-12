import { InjectionToken, inject } from '@angular/core';
import type { AdminLanguageStoragePort } from '../../domain/ports/admin-language-storage.port';
import { AdminLanguageStorageService } from '../services/admin-language-storage.service';

export const ADMIN_LANGUAGE_STORAGE = new InjectionToken<AdminLanguageStoragePort>('ADMIN_LANGUAGE_STORAGE', {
  providedIn: 'root',
  factory: () => inject(AdminLanguageStorageService)
});
