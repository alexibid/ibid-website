import { SHARE_TEXT_FIXTURES } from '../../../mocks/share-text.mock';
import { buildStructuredData } from './share-tags.utils';

describe('structured data', () => {
  it('should keep a home page title from closing the Person JSON-LD script early', () => {
    const block = buildStructuredData(SHARE_TEXT_FIXTURES.hostileHomeTitle);

    expect(block).not.toContain('<');
    expect(JSON.parse(block).jobTitle).toBe(SHARE_TEXT_FIXTURES.hostileJobTitle);
  });
});
