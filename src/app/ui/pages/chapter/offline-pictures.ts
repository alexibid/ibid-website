import type { ImageDimensions } from '../../../infrastructure/services/book.service';

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

export function readImageDimensions(element: Element): ImageDimensions {
  const readSize = (name: string): number => Number(element.getAttribute(name)) || 0;
  return { width: readSize('width'), height: readSize('height') };
}

function toSizedPlaceholder(element: Element): string {
  const { width, height } = readImageDimensions(element);
  const svg = `<svg xmlns="${SVG_NAMESPACE}" width="${width}" height="${height}"/>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function replacePictureFiles(root: DocumentFragment): void {
  root.querySelectorAll('img').forEach(image => {
    image.removeAttribute('srcset');
    image.setAttribute('src', toSizedPlaceholder(image));
  });
  root.querySelectorAll('source').forEach(source => {
    const sized = readImageDimensions(source).width > 0 ? source : source.parentElement?.querySelector('img') ?? source;
    source.setAttribute('srcset', toSizedPlaceholder(sized));
  });
}

export function parseWithoutPictureFiles(html: string): DocumentFragment {
  const template = document.createElement('template');
  template.innerHTML = html;
  replacePictureFiles(template.content);
  return template.content;
}
