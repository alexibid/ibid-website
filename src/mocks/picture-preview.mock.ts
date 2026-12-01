const PREVIEW = 'data:image/webp;base64,UklGRhoAAABXRUJQ';

const WIDE_PREVIEW = 'data:image/webp;base64,V0lERQ==';

export const PICTURE_PREVIEW_FIXTURES = {
  preview: PREVIEW,
  widePreview: WIDE_PREVIEW,
  artDirectedHtml: `<img src="/images/phone.webp" alt="" data-preview="${PREVIEW}" data-preview-wide="${WIDE_PREVIEW}">`,
  html:
    `<img src="/images/opaque.webp" alt="" data-preview="${PREVIEW}">` +
    '<img src="/images/transparent.webp" alt="">' +
    '<img src="/images/remote.webp" alt="" data-preview="https://evil.example/pixel.gif">' +
    '<img src="/images/injected.webp" alt="" data-preview="data:image/webp;base64,AAAA);color:red">'
} as const;
