import { FEATURE_PICTURE_FIXTURES } from '../../../../mocks/feature-picture.mock';
import { OFFLINE_PICTURE_FIXTURES, collectPictureReferences } from '../../../../mocks/offline-pictures.mock';
import { prependProbeCover, splitChapterCover } from './chapter-cover';

const { pictureChapterHtml, pictureFileUrls, placeholderPrefix, desktopMedia } = OFFLINE_PICTURE_FIXTURES;

describe('prependProbeCover', () => {
  it('should prepend the cover to the measuring copy without requesting its picture files', () => {
    const probe = document.createElement('div');
    probe.append(document.createElement('article'));

    prependProbeCover(probe, splitChapterCover(pictureChapterHtml).cover);

    const cover = probe.firstElementChild;
    const references = cover ? collectPictureReferences(cover) : [];
    const image = cover?.querySelector('img');
    expect(cover?.classList.contains('page-body')).toBe(true);
    expect(cover?.querySelector('source')?.getAttribute('media')).toBe(desktopMedia);
    expect([image?.getAttribute('width'), image?.getAttribute('height')]).toEqual(['800', '1200']);
    expect(references.length).toBe(2);
    references.forEach(reference => expect(reference.startsWith(placeholderPrefix)).toBe(true));
    pictureFileUrls.forEach(url => expect(probe.innerHTML).not.toContain(url));
  });

  it('should never let the measuring copy request the WebP files of a feature picture source', () => {
    const probe = document.createElement('div');

    prependProbeCover(probe, splitChapterCover(FEATURE_PICTURE_FIXTURES.variantChapterHtml).cover);

    const references = collectPictureReferences(probe);
    expect(probe.querySelectorAll('source')).toHaveLength(1);
    expect(references).toHaveLength(2);
    references.forEach(reference => expect(reference.startsWith(placeholderPrefix)).toBe(true));
    FEATURE_PICTURE_FIXTURES.variantFileUrls.forEach(url => expect(probe.innerHTML).not.toContain(url));
  });
});
