import { loadPictureSources, usePictureSources, type PictureLibrary } from './picture-source.util';

export type { PictureLibrary };

export async function renderPagePictures(
  library: PictureLibrary,
  htmlPages: readonly string[],
): Promise<string[]> {
  const pictureSources = await loadPictureSources(library, htmlPages);
  return htmlPages.map((html) => usePictureSources(html, pictureSources));
}
