import { vi, type Mock } from 'vitest';
import type { AdminLanguageStoragePort } from '../app/domain/ports/admin-language-storage.port';

export interface AdminLanguageStorageFake extends AdminLanguageStoragePort {
  read: Mock<() => string>;
  write: Mock<(language: string) => void>;
}

export function createAdminLanguageStorageFake(initial = ''): AdminLanguageStorageFake {
  let stored = initial;
  return {
    read: vi.fn(() => stored),
    write: vi.fn((language: string) => { stored = language; })
  };
}
