const FEATURE_PAIR = /<img\b([^>]*\bimg-feature--desktop\b[^>]*)>\s*<img\b([^>]*\bimg-feature--mobile\b[^>]*)>/g;
const DESKTOP_MEDIA = '(min-width: 768px)';
const MOBILE_MODIFIER = /\s*\bimg-feature--mobile\b/;
const WEBP_TYPE = 'image/webp';

interface FeatureSource {
  readonly srcset: string;
  readonly width: string;
  readonly height: string;
}

function attributeOf(attributes: string, name: string): string {
  return new RegExp(`\\b${name}="([^"]*)"`).exec(attributes)?.[1] ?? '';
}

function toFeatureSource(attributes: string): FeatureSource {
  const [srcset, width, height] = ['src', 'width', 'height'].map((name) => attributeOf(attributes, name));
  return { srcset, width, height };
}

function sourceTag(source: FeatureSource, conditions: string): string {
  return `<source${conditions} srcset="${source.srcset}" width="${source.width}" height="${source.height}">`;
}

// WebP only: the host serves AVIF compressed and without a usable length, and Chrome then leaves the
// image out of Largest Contentful Paint on slow connections.
function toFeaturePicture(desktopAttributes: string, mobileAttributes: string): string {
  const desktop = toFeatureSource(desktopAttributes);
  const desktopSource = sourceTag(desktop, ` type="${WEBP_TYPE}" media="${DESKTOP_MEDIA}"`);
  const image = `<img${mobileAttributes.replace(MOBILE_MODIFIER, '')}>`;
  return `<picture class="img-feature-picture">${desktopSource}${image}</picture>`;
}

export function toFeaturePictures(html: string): string {
  return html.replace(FEATURE_PAIR, (_pair, desktop: string, mobile: string) => toFeaturePicture(desktop, mobile));
}
