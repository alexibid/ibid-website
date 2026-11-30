const FEATURE_PAIR = /<img\b([^>]*\bimg-feature--desktop\b[^>]*)>\s*<img\b([^>]*\bimg-feature--mobile\b[^>]*)>/g;
const DESKTOP_MEDIA = '(min-width: 768px)';
const MOBILE_MODIFIER = /\s*\bimg-feature--mobile\b/;
const FEATURE_CLASS = /\bimg-feature\b/;
const PREVIEW_ATTRIBUTE = /\s*\bdata-preview="([^"]*)"/;
const INLINE_IMAGE = 'data:image/';
const LOADING_IMAGE_CLASSES = 'feature-preview__image feature-preview__image--loading';

interface FeatureImage {
  readonly attributes: string;
  readonly preview: string;
}

function attributeOf(attributes: string, name: string): string {
  return new RegExp(`\\b${name}="([^"]*)"`).exec(attributes)?.[1] ?? '';
}

function toFeatureImage(attributes: string): FeatureImage {
  const preview = PREVIEW_ATTRIBUTE.exec(attributes)?.[1] ?? '';
  return { attributes: attributes.replace(PREVIEW_ATTRIBUTE, ''), preview };
}

function desktopSource(attributes: string): string {
  const [srcset, width, height] = ['src', 'width', 'height'].map((name) => attributeOf(attributes, name));
  return `<source media="${DESKTOP_MEDIA}" srcset="${srcset}" width="${width}" height="${height}">`;
}

function picture(source: string, image: string): string {
  return `<picture class="img-feature-picture">${source}${image}</picture>`;
}

function featurePicture(desktop: FeatureImage, mobile: FeatureImage): string {
  return picture(desktopSource(desktop.attributes), `<img${mobile.attributes.replace(MOBILE_MODIFIER, '')}>`);
}

function placeholder(image: FeatureImage, formFactor: 'mobile' | 'desktop'): string {
  const classes = `feature-preview__placeholder feature-preview__placeholder--${formFactor}`;
  return `<img class="${classes}" src="${image.preview}" alt="">`;
}

function previewedFeaturePicture(desktop: FeatureImage, mobile: FeatureImage): string {
  const fullImage = mobile.attributes.replace(MOBILE_MODIFIER, '').replace(FEATURE_CLASS, LOADING_IMAGE_CLASSES);
  const full = picture(desktopSource(desktop.attributes), `<img${fullImage}>`);
  const layers = `${placeholder(mobile, 'mobile')}${full}${placeholder(desktop, 'desktop')}`;
  return `<div class="img-feature feature-preview">${layers}</div>`;
}

function hasPreviews(...images: readonly FeatureImage[]): boolean {
  return images.every((image) => image.preview.startsWith(INLINE_IMAGE));
}

function toFeaturePicture(desktopAttributes: string, mobileAttributes: string): string {
  const [desktop, mobile] = [desktopAttributes, mobileAttributes].map(toFeatureImage);
  return hasPreviews(desktop, mobile) ? previewedFeaturePicture(desktop, mobile) : featurePicture(desktop, mobile);
}

export function toFeaturePictures(html: string): string {
  return html.replace(FEATURE_PAIR, (_pair, desktop: string, mobile: string) => toFeaturePicture(desktop, mobile));
}
