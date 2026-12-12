const HOSTILE_JOB_TITLE = '</script><script>alert(1)</script>';

export const SHARE_TEXT_FIXTURES = {
  hostileJobTitle: HOSTILE_JOB_TITLE,
  hostileHomeTitle: `Fake home — ${HOSTILE_JOB_TITLE}`
} as const;

export const SHARE_IMAGE_ROWS = [
  { location: 'III', file: 'share-oh-save-me.jpg', ptAlt: 'Painel da Oh Save Me! com saldo, orçamento e movimentos' },
  { location: 'IV', file: 'share-papikapi.jpg', ptAlt: 'Dinossauro de papel em 3D na app Papikapi' },
  { location: 'V', file: 'share-tshirtsqfalam.jpg', ptAlt: 'Camisola azul personalizada na app tshirtsqfalam' },
  { location: 'VII', file: 'share-architecture-career.jpg', ptAlt: 'Edifício com arcos e coberturas em tela, imagem 3D' }
] as const;

export const SHARE_FIELDS = {
  languages: ['pt', 'en', 'es', 'fr', 'de'],
  title: 'ibid. | Page',
  description: 'About the page',
  homeTitle: 'Alexandre Santos — Developer',
  unmappedLocation: 'preface',
  homeAlt: 'ibid. Alexandre Santos — Developer'
} as const;
