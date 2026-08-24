import sharp from 'sharp';
import { ALLOWED_IMAGE_MIME, MAX_UPLOAD_BYTES } from './constants';

export class UploadError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function detectMime(buffer: Buffer): Promise<string | null> {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  )
    return 'image/png';
  if (
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50 &&
    buffer.slice(0, 4).toString('ascii') === 'RIFF'
  )
    return 'image/webp';
  return null;
}

/**
 * Validate + process an uploaded photo into a re-encoded JPEG buffer.
 * - Enforces size/type limits (magic-byte sniffing, not just Content-Type)
 * - Strips EXIF/GPS metadata by re-encoding with sharp
 * - Recompresses to ~1280px wide JPEG so photos are small and low-bandwidth
 * The bytes are stored in Postgres (serverless-friendly); no filesystem use.
 */
export async function processImage(file: File): Promise<{ buffer: Buffer; mimeType: string }> {
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new UploadError(413, `Photo too large. Max size is ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB.`);
  }
  if (file.size === 0) throw new UploadError(400, 'Empty file');

  const buf = Buffer.from(await file.arrayBuffer());
  const mime = await detectMime(buf);
  if (!mime || !ALLOWED_IMAGE_MIME.includes(mime as (typeof ALLOWED_IMAGE_MIME)[number])) {
    throw new UploadError(400, 'Only JPEG, PNG or WebP images are allowed.');
  }

  let processed: Buffer;
  try {
    processed = await sharp(buf)
      .rotate()
      .resize({ width: 1280, height: 1280, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 85, mozjpeg: true })
      .toBuffer();
  } catch {
    throw new UploadError(400, 'Unable to process image. The file may be corrupt.');
  }

  return { buffer: processed, mimeType: 'image/jpeg' };
}
