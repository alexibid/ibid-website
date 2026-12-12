import { syncAllChapterPageCounts } from '../../../application/state/chapter-page-counts';
import { createBookPaginationDeps } from '../../../../mocks/chapter-pagination.mock';
import { OFFLINE_PICTURE_FIXTURES, collectPictureReferences } from '../../../../mocks/offline-pictures.mock';
import { estimateChapterPageCount } from './chapter';

const { pictureChapterHtml, pictureFileUrls, placeholderPrefix, pictureViewport } = OFFLINE_PICTURE_FIXTURES;

function createMeasuredHost(): HTMLElement {
  const host = document.createElement('div');
  Object.defineProperty(host, 'clientWidth', { value: pictureViewport.width, configurable: true });
  Object.defineProperty(host, 'clientHeight', { value: pictureViewport.height, configurable: true });
  host.style.columnCount = '2';
  document.body.append(document.createElement('section'));
  document.body.lastElementChild?.append(host);
  return host;
}

function watchMeasuringCopies(parent: Element): { readonly copies: Element[]; readonly observer: MutationObserver } {
  const copies: Element[] = [];
  const collect = (records: readonly MutationRecord[]): void => {
    copies.push(...records.flatMap(record => Array.from(record.addedNodes)).filter(node => node instanceof Element));
  };
  const observer = new MutationObserver(collect);
  observer.observe(parent, { childList: true });
  return { copies, observer };
}

describe('Chapter page counting with pictures', () => {
  const createdImages: string[] = [];

  beforeEach(() => {
    sessionStorage.clear();
    createdImages.length = 0;
    vi.useFakeTimers();
    vi.stubGlobal('Image', class {
      constructor() {
        createdImages.push('image');
      }
    });
  });

  afterEach(() => {
    document.body.replaceChildren();
    sessionStorage.clear();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('should count pages without creating Image requests or putting picture files in the measuring copy', async () => {
    const host = createMeasuredHost();
    const { copies, observer } = watchMeasuringCopies(host.parentElement ?? document.body);
    const deps = createBookPaginationDeps(true, pictureChapterHtml);

    const sync = syncAllChapterPageCounts(host, deps, estimateChapterPageCount);
    await vi.runAllTimersAsync();
    await sync;
    observer.disconnect();

    expect(createdImages).toEqual([]);
    const references = copies.flatMap(copy => collectPictureReferences(copy));
    expect(references.length).toBeGreaterThan(0);
    references.forEach(reference => expect(reference.startsWith(placeholderPrefix)).toBe(true));
    copies.forEach(copy => pictureFileUrls.forEach(url => expect(copy.innerHTML).not.toContain(url)));
  });
});
