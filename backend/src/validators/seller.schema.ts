import { z } from 'zod';
import { BUSINESS_TYPES, KECAMATAN_LIST } from '../lib/enums';

function createCoordinateSchema(min: number, max: number, label: string) {
  return z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((val) => {
      if (val === null || val === undefined) return null;
      if (typeof val === 'string') {
        const trimmed = val.trim();
        if (trimmed === '') return null;
        return Number(trimmed);
      }
      return val;
    })
    .refine((val) => val === null || (Number.isFinite(val) && val >= min && val <= max), {
      message: `${label} harus berupa angka antara ${min} hingga ${max}.`,
    });
}

export const sellerVerificationSubmitSchema = z.object({
  nama_usaha: z
    .string({ error: 'Nama bank sampah / KSM / UMKM wajib diisi.' })
    .trim()
    .min(3, 'Nama bank sampah / KSM / UMKM minimal 3 karakter.')
    .max(150, 'Nama usaha maksimal 150 karakter.'),
  jenis_usaha: z.enum(BUSINESS_TYPES, {
    error: 'Pilih jenis mitra usaha (Bank Sampah, KSM, atau UMKM).',
  }),
  deskripsi_usaha: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((val) => {
      const trimmed = typeof val === 'string' ? val.trim() : '';
      return trimmed.length > 0 ? trimmed : null;
    })
    .refine((val) => val === null || val.length <= 500, {
      message: 'Deskripsi usaha maksimal 500 karakter.',
    }),
  kecamatan: z.enum(KECAMATAN_LIST, {
    error: 'Pilih salah satu dari 5 kecamatan di Kota Banjarmasin.',
  }),
  alamat: z
    .string({ error: 'Alamat lengkap lokasi usaha wajib diisi.' })
    .trim()
    .min(8, 'Masukkan alamat lengkap lokasi usaha atau titik pengambilan (minimal 8 karakter).')
    .max(500, 'Alamat maksimal 500 karakter.'),
  latitude: createCoordinateSchema(-90, 90, 'Koordinat lintang (latitude)'),
  longitude: createCoordinateSchema(-180, 180, 'Koordinat bujur (longitude)'),
});

export type SellerVerificationSubmitInput = z.infer<typeof sellerVerificationSubmitSchema>;
