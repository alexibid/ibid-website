export const NOT_FOUND_ROWS = [
  { label: 'a French address', url: '/fr/x', currentLang: 'pt', lang: 'fr', title: 'Page non trouvée' },
  { label: 'an unknown first segment, using the language of the visitor', url: '/xyz', currentLang: 'de', lang: 'de', title: 'Seite nicht gefunden' },
  { label: 'the old editor address, using the language of the visitor', url: '/admin/foo', currentLang: 'es', lang: 'es', title: 'Página no encontrada' },
  { label: 'a Portuguese address', url: '/pt/nada', currentLang: 'en', lang: 'pt', title: 'Página não encontrada' },
  { label: 'an English address', url: '/en/nothing', currentLang: 'pt', lang: 'en', title: 'Page not found' }
] as const;
