export const PARKING_FIXTURES = {
  textBlockHtml: '<p>First paragraph</p><p>Second paragraph</p>',
  pictureBlockHtml: '<img src="/one.webp" srcset="/one-400.webp 400w, /one-800.webp 800w">',
  anchoredBlockHtml: '<h2 id="section">Section</h2><p>Text</p>',
  pictureSrc: '/one.webp',
  pictureSrcset: '/one-400.webp 400w, /one-800.webp 800w',
  measuredHeight: 320
} as const;

export const AHEAD_FIXTURES = {
  target: { widthPx: 400, pixelRatio: 1 },
  insideFirst: 2,
  insideLast: 3,
  pictureUrl: '/one-400.webp',
  secondPictureBlockHtml: '<img src="/two.webp" srcset="/two-400.webp 400w, /two-800.webp 800w">',
  secondPictureUrl: '/two-400.webp',
  emptyPictureBlockHtml: '<img src="" srcset="">',
  measuredHeight: 320
} as const;
