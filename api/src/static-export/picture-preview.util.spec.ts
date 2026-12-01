import { PICTURE_SOURCE_FIXTURES } from '../mocks/picture-source.mock';
import { encodePicturePreview } from './picture-preview.util';

describe('encodePicturePreview', () => {
  it('should keep the preview of even a very detailed opaque picture small enough to travel inline', async () => {
    const preview = await encodePicturePreview(await PICTURE_SOURCE_FIXTURES.createNoise());

    expect(preview).toMatch(/^data:image\/webp;base64,/);
    expect(preview?.length).toBeLessThanOrEqual(1024);
  });
});
