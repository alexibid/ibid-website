import type { FileSystemPort } from '../storage/file-system.service';
import { exportFeatureVariants, useFeatureVariants } from './feature-variant.util';
import { loadPictureSources, usePictureSources } from './picture-source.util';

export interface PictureLibrary {
  readonly fs: FileSystemPort;
  readonly mediaDir: string;
}

export async function renderPagePictures(
  library: PictureLibrary,
  htmlPages: readonly string[],
): Promise<string[]> {
  const variants = await exportFeatureVariants(library.fs, library.mediaDir, htmlPages);
  const variantPages = htmlPages.map((html) => useFeatureVariants(html, variants));
  const pictureSources = await loadPictureSources({ ...library, variants }, variantPages);
  return variantPages.map((html) => usePictureSources(html, pictureSources));
}
