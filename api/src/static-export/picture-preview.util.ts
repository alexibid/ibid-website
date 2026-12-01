import sharp from 'sharp';

const MAXIMUM_PREVIEW_LENGTH = 1024;
const PREVIEW_WIDTHS: readonly number[] = [32, 24, 16, 8];
const PREVIEW_QUALITY = 40;
const PREVIEW_BLUR_SIGMA = 0.8;
const PREVIEW_PREFIX = 'data:image/webp;base64,';

export async function encodePicturePreview(original: Buffer): Promise<string | undefined> {
  const { isOpaque } = await sharp(original).stats();
  return isOpaque ? encodeAtWidths(original, PREVIEW_WIDTHS) : undefined;
}

async function encodeAtWidths(
  original: Buffer,
  [width, ...narrower]: readonly number[],
): Promise<string | undefined> {
  if (width === undefined) {
    return undefined;
  }
  const encoded = await sharp(original)
    .resize({ width })
    .blur(PREVIEW_BLUR_SIGMA)
    .webp({ quality: PREVIEW_QUALITY })
    .toBuffer();
  const preview = `${PREVIEW_PREFIX}${encoded.toString('base64')}`;
  return preview.length <= MAXIMUM_PREVIEW_LENGTH ? preview : encodeAtWidths(original, narrower);
}
