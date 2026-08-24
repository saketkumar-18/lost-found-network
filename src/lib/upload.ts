import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { ALLOWED_IMAGE_MIME, MAX_UPLOAD_BYTES, UPLOAD_DIR } from './constants';

export class UploadError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

const MIME_BY_BYTES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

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
 * Validate + compress + safely store an uploaded photo.
 * - Enforces size/type limits (magic-byte sniffing, not just Content-Type)
 * - Strips EXIF/GPS metadata via re-encoding with sharp
 * - Recompresses to ~1280px wide JPEG (max ~90% quality) for low bandwidth
 * - Stores with random filename; public path returned for serving
 */
export async function processAndStoreImage(file: File): Promise<string> {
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

  const ext = MIME_BY_BYTES['image/jpeg'];
  const filename = `${crypto.randomBytes(16).toString('hex')}${ext}`;
  const dir = path.resolve(process.cwd(), UPLOAD_DIR);
  await fs.mkdir(dir, { recursive: true });
  const fullPath = path.join(dir, filename);
  await fs.writeFile(fullPath, processed);

  const relPath = path.posix.join('uploads', filename);
  return `/${relPath}`;
}

export async function deleteStoredImage(publicPath: string): Promise<void> {
  const safe = path.posix.normalize(publicPath).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.resolve(process.cwd(), UPLOAD_DIR, '..', safe);
  const uploadsRoot = path.resolve(process.cwd(), UPLOAD_DIR);
  if (!fullPath.startsWith(path.dirname(uploadsRoot))) return;
  await fs.rm(fullPath, { force: true });
}
