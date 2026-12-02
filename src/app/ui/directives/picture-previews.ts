const IMAGE_TAG = /<img\b[^>]*>/g;
const SOURCE = /\ssrc="([^"]*)"/;
const LAZY_LOADING = /\bloading="lazy"/;
const PREVIEW = /\sdata-preview="(data:image\/webp;base64,[A-Za-z0-9+/]+={0,2})"/;
const WIDE_PREVIEW = /\sdata-preview-wide="(data:image\/webp;base64,[A-Za-z0-9+/]+={0,2})"/;

function previewStyleOf(preview: string, widePreview: string | undefined): string {
  return widePreview
    ? `--picture-preview:url(${preview});--picture-preview-wide:url(${widePreview})`
    : `background-image:url(${preview})`;
}

function previewStylesOf(html: string): ReadonlyMap<string, string> {
  const entries = (html.match(IMAGE_TAG) ?? []).flatMap((tag): [string, string][] => {
    const [source, preview] = [SOURCE.exec(tag)?.[1], PREVIEW.exec(tag)?.[1]];
    return source && preview ? [[source, previewStyleOf(preview, WIDE_PREVIEW.exec(tag)?.[1])]] : [];
  });
  return new Map(entries);
}

function lazySourcesOf(html: string): ReadonlySet<string> {
  const sources = (html.match(IMAGE_TAG) ?? []).flatMap((tag): string[] => {
    const source = SOURCE.exec(tag)?.[1];
    return source && LAZY_LOADING.test(tag) ? [source] : [];
  });
  return new Set(sources);
}

export function withLazyLoading(sanitizedHtml: string, rawHtml: string): string {
  const lazySources = lazySourcesOf(rawHtml);
  if (lazySources.size === 0) return sanitizedHtml;
  return sanitizedHtml.replace(IMAGE_TAG, (tag) => {
    const source = SOURCE.exec(tag)?.[1];
    if (!source || !lazySources.has(source) || LAZY_LOADING.test(tag)) return tag;
    return tag.replace('<img', '<img loading="lazy"');
  });
}

export function showPicturePreviews(element: Element, html: string): void {
  const styles = previewStylesOf(html);
  Array.from(element.querySelectorAll('img')).forEach((image) => {
    const style = styles.get(image.getAttribute('src') ?? '');
    if (style) image.setAttribute('style', style);
  });
}
