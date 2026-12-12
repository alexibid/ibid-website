import { inject } from '@angular/core';
import { RouterStateSnapshot, ResolveFn } from '@angular/router';
import { UI_I18N } from '../../domain/constants/ui-i18n';
import { extractLanguageFromPath } from '../../domain/constants/languages';
import { isRecord } from '../../domain/models/static-routes.model';
import { I18nService } from '../services/i18n.service';

const DOCUMENT_TITLE_PATH = ['not-found', 'document-title'] as const;

function resolveLanguage(state: RouterStateSnapshot): string {
  return extractLanguageFromPath(state.url) || inject(I18nService).currentLangCode();
}

function readDocumentTitle(lang: string): string {
  const [section, key] = DOCUMENT_TITLE_PATH;
  const table: unknown = UI_I18N[lang];
  const entry = isRecord(table) ? table[section] : undefined;
  const title = isRecord(entry) ? entry[key] : undefined;
  return typeof title === 'string' ? title : '';
}

export const NOT_FOUND_ROUTE_DATA: Readonly<Record<'lang' | 'title', ResolveFn<string>>> = {
  lang: (_route, state) => resolveLanguage(state),
  title: (_route, state) => readDocumentTitle(resolveLanguage(state))
};
