import { mkdir, unlink } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { randomUUID } from 'node:crypto';
import { env } from '../config/env';
import { AppError } from './app-error';

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const ALLOWED_DOC_MIME_TYPES = ['image/jpeg', 'image/png', 'application/pdf'] as const;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB sesuai RULES.md

export type PublicBucket = 'products';
export type PrivateBucket = 'verifications' | 'reports';

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};

export function resolveSafePath(baseDir: string, relativePath: string): string {
  const normalizedBase = resolve(baseDir);
  const targetPath = resolve(normalizedBase, relativePath);

  if (targetPath !== normalizedBase && !targetPath.startsWith(normalizedBase + sep)) {
    throw new AppError('Lokasi berkas tidak valid.', 400);
  }

  return targetPath;
}

export function validateUploadFile(
  file: File,
  allowedMimeTypes: readonly string[],
  maxBytes = MAX_UPLOAD_BYTES
): void {
  if (!allowedMimeTypes.includes(file.type)) {
    throw new AppError('Format berkas tidak didukung. Gunakan JPG, PNG, WebP, atau PDF sesuai ketentuan.', 422, {
      file: ['Format berkas tidak didukung.'],
    });
  }

  if (file.size <= 0) {
    throw new AppError('Berkas yang diunggah kosong.', 422, {
      file: ['Berkas yang diunggah kosong.'],
    });
  }

  if (file.size > maxBytes) {
    throw new AppError('Ukuran berkas melebihi batas maksimal 5 MB.', 422, {
      file: ['Ukuran berkas maksimal 5 MB.'],
    });
  }
}

export function buildStoredFilename(mimeType: string, originalName?: string): string {
  const extFromMime = MIME_TO_EXT[mimeType];
  const extFromName = originalName ? extname(originalName).toLowerCase() : '';
  const safeExt = extFromMime ?? (['.jpg', '.jpeg', '.png', '.webp', '.pdf'].includes(extFromName) ? extFromName : '.bin');
  return `${randomUUID()}${safeExt}`;
}

export async function savePublicFile(
  bucket: PublicBucket,
  filename: string,
  content: Uint8Array | ArrayBuffer
): Promise<{ relativePath: string; absolutePath: string; publicUrl: string }> {
  const baseDir = resolve(env.STORAGE_PUBLIC_DIR);
  const relativePath = `${bucket}/${filename}`;
  const absolutePath = resolveSafePath(baseDir, relativePath);

  await mkdir(resolve(baseDir, bucket), { recursive: true });
  await Bun.write(absolutePath, content);

  const publicUrl = `${env.APP_URL.replace(/\/$/, '')}/storage/${relativePath}`;
  return { relativePath, absolutePath, publicUrl };
}

export async function savePrivateFile(
  bucket: PrivateBucket,
  filename: string,
  content: Uint8Array | ArrayBuffer
): Promise<{ relativePath: string; absolutePath: string }> {
  const baseDir = resolve(env.STORAGE_PRIVATE_DIR);
  const relativePath = `${bucket}/${filename}`;
  const absolutePath = resolveSafePath(baseDir, relativePath);

  await mkdir(resolve(baseDir, bucket), { recursive: true });
  await Bun.write(absolutePath, content);

  return { relativePath, absolutePath };
}

export async function deleteStoredFile(visibility: 'public' | 'private', relativePath: string): Promise<void> {
  const baseDir = resolve(visibility === 'public' ? env.STORAGE_PUBLIC_DIR : env.STORAGE_PRIVATE_DIR);
  const absolutePath = resolveSafePath(baseDir, relativePath);

  try {
    await unlink(absolutePath);
  } catch (err) {
    if ((err as NodeJS.ErrnoException)?.code !== 'ENOENT') {
      throw err;
    }
  }
}

export function getMimeTypeFromPath(filePath: string): string {
  const ext = extname(filePath).toLowerCase();
  switch (ext) {
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.png':
      return 'image/png';
    case '.webp':
      return 'image/webp';
    case '.pdf':
      return 'application/pdf';
    default:
      return 'application/octet-stream';
  }
}
