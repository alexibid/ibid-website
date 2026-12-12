import type { SupportedLanguage } from './languages';

export type SharedImageLocation = 'III' | 'IV' | 'V' | 'VII';

export interface SharedImage {
  readonly file: string;
  readonly alt: Readonly<Record<SupportedLanguage, string>>;
}

export const SHARED_IMAGES: Readonly<Record<SharedImageLocation, SharedImage>> = {
  III: {
    file: 'share-oh-save-me.jpg',
    alt: {
      pt: 'Painel da Oh Save Me! com saldo, orçamento e movimentos',
      en: 'Oh Save Me! dashboard with balance, budget and transactions',
      es: 'Panel de Oh Save Me! con saldo, presupuesto y movimientos',
      fr: 'Tableau de bord Oh Save Me! avec solde, budget et opérations',
      de: 'Oh Save Me!-Übersicht mit Saldo, Budget und Buchungen'
    }
  },
  IV: {
    file: 'share-papikapi.jpg',
    alt: {
      pt: 'Dinossauro de papel em 3D na app Papikapi',
      en: '3D paper dinosaur in the Papikapi app',
      es: 'Dinosaurio de papel en 3D en la app Papikapi',
      fr: "Dinosaure en papier 3D dans l'application Papikapi",
      de: '3D-Papierdinosaurier in der Papikapi-App'
    }
  },
  V: {
    file: 'share-tshirtsqfalam.jpg',
    alt: {
      pt: 'Camisola azul personalizada na app tshirtsqfalam',
      en: 'Blue hoodie being customised in the tshirtsqfalam app',
      es: 'Sudadera azul personalizada en la app tshirtsqfalam',
      fr: "Sweat bleu personnalisé dans l'application tshirtsqfalam",
      de: 'Blauer Hoodie in der tshirtsqfalam-App gestaltet'
    }
  },
  VII: {
    file: 'share-architecture-career.jpg',
    alt: {
      pt: 'Edifício com arcos e coberturas em tela, imagem 3D',
      en: 'Building with arches and fabric canopies, 3D render',
      es: 'Edificio con arcos y cubiertas de lona, imagen 3D',
      fr: 'Bâtiment avec arches et toiles tendues, image 3D',
      de: 'Gebäude mit Bögen und Membrandächern, 3D-Bild'
    }
  }
};

export function isSharedImageLocation(value: string): value is SharedImageLocation {
  return Object.keys(SHARED_IMAGES).includes(value);
}
