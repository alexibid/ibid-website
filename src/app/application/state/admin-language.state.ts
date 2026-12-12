import { Injectable, inject, signal } from '@angular/core';
import { ADMIN_LANGUAGE_STORAGE } from '../../infrastructure/tokens/admin-language-storage.token';

@Injectable({
  providedIn: 'root'
})
export class AdminLanguageState {
  private readonly adminLanguageStorage = inject(ADMIN_LANGUAGE_STORAGE);

  public readonly isAdmin = signal<boolean>(false);
  public readonly adminLang = signal<string | null>(null);
  public readonly adminAction = signal<string | null>(null);

  public apply(url: string): void {
    this.isAdmin.set(url.startsWith('/admin'));

    const adminLangMatch = url.match(/\/admin\/([a-z]{2})(?:\/|$)/);
    if (adminLangMatch) {
      this.adminLang.set(adminLangMatch[1]);
      this.adminLanguageStorage.write(adminLangMatch[1]);
    } else if (url === '/admin') {
      this.adminLang.set(null);
    } else if (url.startsWith('/admin/')) {
      const saved = this.adminLanguageStorage.read();
      if (saved) this.adminLang.set(saved);
    }

    const actionMatch = url.match(/\/admin\/(create|update|read|delete)/);
    this.adminAction.set(actionMatch ? actionMatch[1] : null);
  }
}
