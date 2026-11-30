import { InjectionToken } from '@angular/core';
import type { AdminContentRepository } from '../../domain/repositories/content.repository';

export const ADMIN_CONTENT_REPOSITORY = new InjectionToken<AdminContentRepository>(
  'ADMIN_CONTENT_REPOSITORY'
);
