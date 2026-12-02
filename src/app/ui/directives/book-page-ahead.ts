import { type PictureTarget, pickPictureUrl } from '../../domain/utils/picture-source.utils';
import { type PageBlock, isSinglePage } from './book-page-blocks';
import { parkedPictureSources } from './book-page-parking';

export function aheadPictureUrls(
  blocks: readonly PageBlock[],
  isAhead: (first: number, last: number) => boolean,
  target: PictureTarget
): readonly string[] {
  const urls = blocks
    .filter(block => isSinglePage(block) && isAhead(block.first, block.last))
    .flatMap(block => parkedPictureSources(block.element))
    .map(sources => pickPictureUrl(sources, target))
    .filter(url => url !== '');
  return Array.from(new Set(urls));
}
