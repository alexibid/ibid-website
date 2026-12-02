import { PICTURE_SOURCE_ROWS } from '../../../mocks/page-window.mock';
import { pickPictureUrl } from './picture-source.utils';

describe('picture source', () => {
  it.each(PICTURE_SOURCE_ROWS)(
    'should pick the url the browser would load for $label',
    ({ sources, target, url }) => {
      expect(pickPictureUrl(sources, target)).toBe(url);
    }
  );
});
