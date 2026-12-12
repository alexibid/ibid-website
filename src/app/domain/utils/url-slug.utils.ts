export function slugFromUrl(rawUrl: string): string {
  return rawUrl.split(/[?#]/)[0].replace(/^\/+|\/+$/g, '');
}
