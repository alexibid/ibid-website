export type PictureShape = 'wide' | 'square' | 'tall' | 'unknown';

export interface PictureSize {
  readonly width: number;
  readonly height: number;
}

const SQUARE_RATIO_MIN = 0.9;
const SQUARE_RATIO_MAX = 1.1;
const IMAGE_TAG = /<img\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
const FEATURE_CLASSES = [
  'img-feature',
  'img-landscape-a',
  'img-landscape-b',
  'img-feature--desktop',
  'img-feature--mobile',
];
const CLASS_ATTRIBUTE = /\sclass\s*=\s*"([^"]*)"/i;

export function classifyPictureShape(size: PictureSize): PictureShape {
  if (!(size.width > 0) || !(size.height > 0)) return 'unknown';
  const ratio = size.height / size.width;
  if (ratio > SQUARE_RATIO_MAX) return 'tall';
  if (ratio < SQUARE_RATIO_MIN) return 'wide';
  return 'square';
}

function readNumber(tag: string, name: string): number {
  const value = new RegExp(`\\s${name}\\s*=\\s*"([^"]*)"`, 'i').exec(tag)?.[1];
  return Number(value) || 0;
}

function readClasses(tag: string): readonly string[] {
  return (CLASS_ATTRIBUTE.exec(tag)?.[1] ?? '').split(/\s+/).filter(Boolean);
}

function hasPlacementClass(tag: string): boolean {
  const classes = readClasses(tag);
  return FEATURE_CLASSES.some((name) => classes.includes(name));
}

function addFeatureClass(tag: string): string {
  if (CLASS_ATTRIBUTE.test(tag)) {
    return tag.replace(CLASS_ATTRIBUTE, (_match, classes: string) => ` class="${classes} img-feature"`);
  }
  return tag.replace(/^<img\b/i, '<img class="img-feature"');
}

function markTallPicture(tag: string): string {
  const shape = classifyPictureShape({ width: readNumber(tag, 'width'), height: readNumber(tag, 'height') });
  return shape === 'tall' && !hasPlacementClass(tag) ? addFeatureClass(tag) : tag;
}

export function markTallPictures(html: string): string {
  return html.replace(IMAGE_TAG, markTallPicture);
}
