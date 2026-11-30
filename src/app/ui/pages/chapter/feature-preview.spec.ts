import { resolve } from 'node:path';
import { expectStylesheetRules } from '../../../../mocks/css-rules.mock';
import { FEATURE_PREVIEW_FIXTURES } from '../../../../mocks/feature-preview.mock';
import { OFFLINE_PICTURE_FIXTURES, collectPictureReferences } from '../../../../mocks/offline-pictures.mock';
import { prependProbeCover, splitChapterCover } from './chapter-cover';

const fixtures = FEATURE_PREVIEW_FIXTURES;

interface MeasuredImage { readonly path: readonly number[]; readonly area: number; readonly inline: boolean; }
interface CriticalSelectionTool {
  readonly lcpImagePathsOf: (results: readonly { readonly images: readonly MeasuredImage[] }[]) => readonly (readonly number[])[];
}

function createFeatureImage(): HTMLImageElement {
  const container = document.createElement('div');
  container.innerHTML = splitChapterCover(fixtures.previewedChapterHtml).cover;
  document.body.append(container);
  const image = container.querySelector<HTMLImageElement>('.feature-preview__image');
  if (!image) throw new Error('Cover has no full feature picture');
  return image;
}

function stubDecode(image: HTMLImageElement, result: Promise<void>): void {
  Object.defineProperty(image, 'decode', { value: () => result, configurable: true });
}

describe('Feature preview', () => {
  beforeAll(() => {
    new Function(fixtures.revealScript())();
  });

  afterEach(() => document.body.replaceChildren());

  it('should put the preview in the cover so it shows before the chapter header', () => {
    const { cover, body } = splitChapterCover(fixtures.previewedChapterHtml);

    expect(cover).toContain('feature-preview__placeholder');
    expect(body).not.toContain('data:image');
  });

  it('should sharpen the full picture only after it has loaded and decoded', async () => {
    const image = createFeatureImage();
    let finishDecode = (): void => undefined;
    stubDecode(image, new Promise<void>(resolve => { finishDecode = resolve; }));

    image.dispatchEvent(new Event('load'));
    await Promise.resolve();
    expect(image.classList.contains(fixtures.loadingClass)).toBe(true);

    finishDecode();
    await vi.waitFor(() => expect(image.classList.contains(fixtures.loadingClass)).toBe(false));
  });

  it('should drop the blur when the full picture fails to load or decode', async () => {
    const failed = createFeatureImage();
    const undecodable = createFeatureImage();
    stubDecode(undecodable, Promise.reject(new Error('decode failed')));

    failed.dispatchEvent(new Event('error'));
    undecodable.dispatchEvent(new Event('load'));

    await vi.waitFor(() => {
      expect(failed.classList.contains(fixtures.loadingClass)).toBe(false);
      expect(undecodable.classList.contains(fixtures.loadingClass)).toBe(false);
    });
  });

  it('should leave the preview pictures out of the files the page counter can request', () => {
    const probe = document.createElement('div');

    prependProbeCover(probe, splitChapterCover(fixtures.previewedChapterHtml).cover);

    const references = collectPictureReferences(probe);
    expect(references).toHaveLength(4);
    references.forEach(reference => expect(reference.startsWith(OFFLINE_PICTURE_FIXTURES.placeholderPrefix)).toBe(true));
  });

  it('should give the high fetch priority to the full picture, never to the inline preview', async () => {
    const { lcpImagePathsOf } = await vi.importActual<CriticalSelectionTool>(
      resolve('tools/static-css/critical-selection.mjs')
    );
    const images = [{ path: [0, 0, 0], area: 1000, inline: true }, { path: [0, 0, 1], area: 1000, inline: false }];

    expect(lcpImagePathsOf([{ images }])).toEqual([[0, 0, 1]]);
  });

  it('should blur only while scripts can sharpen it and skip the transition for reduced motion', () => {
    expectStylesheetRules(fixtures.stylesheet, [
      [/\.feature-preview$/, /display: grid/],
      [/\.feature-preview__placeholder$/, /filter: blur\(var\(--feature-preview-blur\)\)/],
      [/\.feature-preview__placeholder--mobile$/, /display: none/, /min-width: 768px/],
      [/\.feature-preview__placeholder--desktop$/, /display: none/],
      [/\.feature-preview__placeholder--desktop$/, /display: block/, /min-width: 768px/],
      [/\.feature-preview__image$/, /z-index: 1/],
      [/\.feature-preview__image--loading$/, /filter: blur\(var\(--feature-preview-blur\)\)/, /scripting: enabled/],
      [/\.feature-preview__image$/, /filter: blur\(0\)/],
      [/\.feature-preview__image$/, /transition: filter var\(--feature-preview-duration\)/],
      [/\.feature-preview__image$/, /transition: none/, /prefers-reduced-motion: reduce/]
    ]);
  });
});
