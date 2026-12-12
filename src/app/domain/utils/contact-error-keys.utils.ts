import type { ContactFieldErrorCode, ContactFieldErrors, ContactFieldName } from '../models/contact.model';
import { CONTACT_FIELD_ERROR_KEYS } from '../constants/contact-i18n';
import { CONTACT_FIELD_ORDER } from '../validators/contact-form.validator';

export function contactErrorKeysOf(visible: ContactFieldErrors): Partial<Record<ContactFieldName, string>> {
  const mapped: Partial<Record<ContactFieldName, string>> = {};

  for (const field of CONTACT_FIELD_ORDER) {
    const code = visible[field];
    if (code !== undefined) {
      const fieldKeys: Readonly<Partial<Record<ContactFieldErrorCode, string>>> =
        CONTACT_FIELD_ERROR_KEYS[field];
      const key = fieldKeys[code];
      if (key !== undefined) {
        mapped[field] = key;
      }
    }
  }

  return mapped;
}
