import sharp from 'sharp';
import { randomUUID } from 'node:crypto';
import { ALLOWED_IMAGE_MIME_TYPES, MAX_UPLOAD_BYTES } from '../lib/storage';
import { ValidationError } from '../lib/app-error';

export interface OptimizedImageResult {
  buffer: Buffer;
  filename: string;
  mimeType: 'image/webp';
}

export interface ImageOptimizer {
  optimizeProductPhoto(file: File): Promise<OptimizedImageResult>;
}

const MAX_IMAGE_WIDTH = 1200;
const WEBP_QUALITY = 80;

export function createSharpImageOptimizer(): ImageOptimizer {
  return {
    async optimizeProductPhoto(file: File): Promise<OptimizedImageResult> {
      if (
        !ALLOWED_IMAGE_MIME_TYPES.includes(
          file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
        )
      ) {
        throw new ValidationError(
          { fotos: ['Format foto harus JPG, PNG, atau WebP.'] },
          'Format foto produk tidak didukung.'
        );
      }

      if (file.size <= 0) {
        throw new ValidationError(
          { fotos: ['Berkas foto produk tidak boleh kosong.'] },
          'Berkas foto produk tidak valid.'
        );
      }

      if (file.size > MAX_UPLOAD_BYTES) {
        throw new ValidationError(
          { fotos: ['Ukuran setiap foto maksimal 5 MB.'] },
          'Ukuran foto produk melebihi batas maksimal 5 MB.'
        );
      }

      const rawBuffer = Buffer.from(await file.arrayBuffer());

      try {
        const optimizedBuffer = await sharp(rawBuffer)
          .rotate()
          .resize({ width: MAX_IMAGE_WIDTH, withoutEnlargement: true })
          .webp({ quality: WEBP_QUALITY })
          .toBuffer();

        return {
          buffer: optimizedBuffer,
          filename: `${randomUUID()}.webp`,
          mimeType: 'image/webp',
        };
      } catch {
        throw new ValidationError(
          { fotos: ['Berkas gambar rusak atau tidak dapat diproses.'] },
          'Foto produk gagal diproses.'
        );
      }
    },
  };
}

export const imageOptimizer = createSharpImageOptimizer();
