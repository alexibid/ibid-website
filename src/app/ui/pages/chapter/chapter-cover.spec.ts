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
});
