import type { CmsPage } from '../app/domain/models/cms.interface';
import { PageType } from '../app/domain/models/page-type.enum';

export const EXIT_SECTION_ORDER_ROWS = {
  shuffled: ['back-cover', 'contact-form', 'about'],
  ordered: ['contact-form', 'about', 'back-cover'],
  withUnknown: ['extra-one', 'about', 'extra-two', 'contact-form', ''],
  unknownLast: ['contact-form', 'about', 'extra-one', 'extra-two', 'location-missing']
} as const;

export function createExitSection(location: string): CmsPage {
  const isMissing = location === '';
  return {
    id: isMissing ? 'location-missing' : location,
    title: location,
    content: '',
    type: PageType.Exit,
    lang: 'pt',
    metadata: isMissing ? {} : { location }
  };
}
