import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import type { AdminLanguageStoragePort } from '../../domain/ports/admin-language-storage.port';

const STORAGE_KEY = 'lastAdminLang';

@Injectable({ providedIn: 'root' })
export class AdminLanguageStorageService implements AdminLanguageStoragePort {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  read(): string {
    if (!this.isBrowser) return '';
    try {
      return localStorage.getItem(STORAGE_KEY) ?? '';
    } catch {
      return '';
    }
  }

  write(language: string): void {
    if (!this.isBrowser) return;
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      return;
    }
  }
}
