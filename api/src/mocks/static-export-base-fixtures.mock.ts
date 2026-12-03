export const BASE_PAGES = [
  {
    id: 'home-pt-1',
    title: 'Capa PT',
    content: '<p>Capa</p><script>alert(1)</script>',
    type: 'home',
    lang: 'pt',
    location: 'front-cover',
    metadata: { location: 'front-cover', old_id: 1 }
  },
  {
    id: 'home-pt-2',
    title: 'Índice PT',
    content: '<p>1</p>',
    type: 'home',
    lang: 'pt',
    location: 'index',
    metadata: { location: 'index', old_id: 2 }
  },
  {
    id: 'home-en-1',
    title: 'Cover EN',
    content: '<p>Cover</p>',
    type: 'home',
    lang: 'en',
    location: 'front-cover',
    metadata: { location: 'front-cover' }
  },
  {
    id: 'chapter-pt-1',
    title: 'Capítulo I',
    content: '<div class="project-card"><p>Texto PT</p></div>',
    type: 'chapter',
    lang: 'pt',
    location: 'I',
    metadata: { location: 'I' }
  },
  {
    id: 'chapter-es-1',
    title: 'Capítulo I ES',
    content: '<p>Texto ES</p>',
    type: 'chapter',
    lang: 'es',
    location: 'I',
    metadata: { location: 'I' }
  },
  {
    id: 'exit-fr-1',
    title: 'Coordonnées',
    content: '<p>Contact FR</p>',
    type: 'exit',
    lang: 'fr',
    location: 'contact-form',
    metadata: { location: 'contact-form' }
  }
];

export const BASE_URLS = [
  { id: 'url-1', url: '', lang: 'pt', pageId: 'home-pt-1' },
  { id: 'url-2', url: 'indice', lang: 'pt', pageId: 'home-pt-2' },
  { id: 'url-3', url: '', lang: 'en', pageId: 'home-en-1' },
  { id: 'url-4', url: 'capitulo-1', lang: 'pt', pageId: 'chapter-pt-1' },
  { id: 'url-5', url: 'capitulo-1-es', lang: 'es', pageId: 'chapter-es-1' },
  { id: 'url-6', url: 'coordonnees', lang: 'fr', pageId: 'exit-fr-1' }
];

export const BASE_MEDIA = [
  {
    id: 'media-seed-1',
    filename: 'seed-hero.png',
    url: '/images/seed-hero.png',
    mimeType: 'image/png',
    sizeBytes: 128
  }
];
