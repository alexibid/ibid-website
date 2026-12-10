import type { Provider } from '@angular/core';
import { vi } from 'vitest';
import type { CmsPage, CmsUrl } from '../app/domain/models/cms.interface';
import type { ContentReadRepository } from '../app/domain/repositories/content.repository';
import { CONTENT_READ_REPOSITORY } from '../app/infrastructure/tokens/content-repository.token';

export function createEmptyContentRepository(): ContentReadRepository {
  return {
    loadSections: vi.fn(async (): Promise<CmsPage[]> => []),
    getUrls: vi.fn(async (): Promise<CmsUrl[]> => []),
    getPages: vi.fn(async (): Promise<CmsPage[]> => []),
    getPage: vi.fn(async (id: string): Promise<CmsPage> => {
      throw new Error(`Page not found: ${id}`);
    })
  };
}

export function provideEmptyContentRepository(): Provider {
  return { provide: CONTENT_READ_REPOSITORY, useValue: createEmptyContentRepository() };
}
