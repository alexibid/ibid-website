const FEATURE_PAIR = /<img\b([^>]*\bimg-feature--desktop\b[^>]*)>\s*<img\b([^>]*\bimg-feature--mobile\b[^>]*)>/g;
const DESKTOP_SOURCE = /<source\b([^>]*\bmedia="\(min-width: 768px\)"[^>]*)>/g;
const DESKTOP_MEDIA = '(min-width: 768px)';
const MOBILE_MODIFIER = /\s*\bimg-feature--mobile\b/;
const WEBP_TYPE = 'image/webp';
const DENSITY_CANDIDATE = /^(\S+)\s+(\d+(?:\.\d+)?)x$/;

interface FeatureSource {
  readonly srcset: string;
  readonly sizes: string;
  readonly width: string;
  readonly height: string;
}

function attributeOf(attributes: string, name: string): string {
  return new RegExp(`\\b${name}="([^"]*)"`).exec(attributes)?.[1] ?? '';
}

function highestDensityUrl(srcset: string): string | undefined {
  const candidates = srcset
    .split(',')
    .map((entry) => DENSITY_CANDIDATE.exec(entry.trim()))
    .filter((match): match is RegExpExecArray => match !== null)
    .map((match) => ({ url: match[1], density: Number(match[2]) }));
  if (candidates.length === 0) return undefined;
  return candidates.reduce((best, item) => (item.density > best.density ? item : best)).url;
}

function toFeatureSource(attributes: string): FeatureSource {
  const [src, candidates, sizes, width, height] = ['src', 'srcset', 'sizes', 'width', 'height'].map((name) =>
    attributeOf(attributes, name)
  );
  const desktopOnly = highestDensityUrl(candidates);
  return { srcset: desktopOnly ?? (candidates || src), sizes: desktopOnly ? '' : sizes, width, height };
}

function sourceTag(source: FeatureSource, conditions: string): string {
  const sizes = source.sizes ? ` sizes="${source.sizes}"` : '';
  return `<source${conditions} srcset="${source.srcset}"${sizes} width="${source.width}" height="${source.height}">`;
}

function toFeaturePicture(desktopAttributes: string, mobileAttributes: string): string {
  const desktop = toFeatureSource(desktopAttributes);
  const desktopSource = sourceTag(desktop, ` type="${WEBP_TYPE}" media="${DESKTOP_MEDIA}"`);
  const preview = attributeOf(desktopAttributes, 'data-preview');
  const widePreview = preview ? ` data-preview-wide="${preview}"` : '';
  const image = `<img${mobileAttributes.replace(MOBILE_MODIFIER, '')}${widePreview}>`;
  return `<picture class="img-feature-picture">${desktopSource}${image}</picture>`;
}

function collapseDesktopSource(attributes: string): string {
  const desktopOnly = highestDensityUrl(attributeOf(attributes, 'srcset'));
  if (!desktopOnly) return `<source${attributes}>`;
  const updated = attributes
    .replace(/\bsrcset="[^"]*"/, `srcset="${desktopOnly}"`)
    .replace(/\s*\bsizes="[^"]*"/, '');
  return `<source${updated}>`;
}

export function toFeaturePictures(html: string): string {
  return html
    .replace(FEATURE_PAIR, (_pair, desktop: string, mobile: string) => toFeaturePicture(desktop, mobile))
    .replace(DESKTOP_SOURCE, (_tag, attributes: string) => collapseDesktopSource(attributes));
}
