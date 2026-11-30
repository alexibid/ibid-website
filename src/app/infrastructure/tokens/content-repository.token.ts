import { InjectionToken } from '@angular/core';
import type { ContentReadRepository } from '../../domain/repositories/content.repository';

export const CONTENT_READ_REPOSITORY = new InjectionToken<ContentReadRepository>(
  'CONTENT_READ_REPOSITORY'
);
