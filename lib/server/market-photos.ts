import sharp from 'sharp';
import { ApiError } from './errors';

// Decode and re-encode uploads. Never serve original bytes or camera metadata.
export async function preparePhotos(photos: string[]) {
  const result: string[] = [];
  for (const photo of photos) {
    try {
      const bytes = Buffer.from(photo.slice('data:image/jpeg;base64,'.length), 'base64');
      if (bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255) throw Error();
      const image = await sharp(bytes, { limitInputPixels: 960 * 960, failOn: 'warning' })
        .rotate().resize(960, 960, { fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 80 }).toBuffer();
      result.push(image.toString('base64'));
    } catch {
      throw new ApiError(400, 'Choose a different photo.');
    }
  }
  return result;
}
