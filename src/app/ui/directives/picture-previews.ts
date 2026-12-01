const IMAGE_TAG = /<img\b[^>]*>/g;
const SOURCE = /\ssrc="([^"]*)"/;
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

export function showPicturePreviews(element: Element, html: string): void {
  const styles = previewStylesOf(html);
  Array.from(element.querySelectorAll('img')).forEach((image) => {
    const style = styles.get(image.getAttribute('src') ?? '');
    if (style) image.setAttribute('style', style);
  });
}
