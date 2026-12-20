import { z } from 'zod';
import { KECAMATAN_LIST } from '../lib/enums';

const optionalPhoneSchema = z
  .string()
  .trim()
  .max(20, 'Nomor telepon maksimal 20 karakter.')
  .optional()
  .nullable()
  .transform((val) => (val && val.length > 0 ? val : null));

const optionalKecamatanSchema = z
  .union([z.enum(KECAMATAN_LIST, { error: 'Pilih salah satu dari 5 kecamatan di Kota Banjarmasin.' }), z.literal(''), z.null()])
  .optional()
  .transform((val) => (val && val.length > 0 ? val : null));

export const registerSchema = z.object({
  nama: z
    .string({ error: 'Nama lengkap wajib diisi.' })
    .trim()
    .min(2, 'Nama lengkap minimal 2 karakter.')
    .max(100, 'Nama lengkap maksimal 100 karakter.'),
  email: z
    .string({ error: 'Alamat email wajib diisi.' })
    .trim()
    .toLowerCase()
    .min(1, 'Alamat email wajib diisi.')
    .email('Format alamat email belum valid.')
    .max(150, 'Alamat email maksimal 150 karakter.'),
  kata_sandi: z
    .string({ error: 'Kata sandi wajib diisi.' })
    .min(8, 'Kata sandi minimal 8 karakter agar akun aman.')
    .max(100, 'Kata sandi maksimal 100 karakter.'),
  no_telepon: optionalPhoneSchema,
  kecamatan: optionalKecamatanSchema,
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z
    .string({ error: 'Alamat email wajib diisi.' })
    .trim()
    .toLowerCase()
    .min(1, 'Alamat email wajib diisi.')
    .email('Format alamat email belum valid.'),
  kata_sandi: z
    .string({ error: 'Kata sandi wajib diisi.' })
    .min(1, 'Kata sandi wajib diisi.'),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const updateProfileSchema = z
  .object({
    nama: z
      .string({ error: 'Nama lengkap wajib diisi.' })
      .trim()
      .min(2, 'Nama lengkap minimal 2 karakter.')
      .max(100, 'Nama lengkap maksimal 100 karakter.'),
    no_telepon: optionalPhoneSchema,
    kecamatan: optionalKecamatanSchema,
    kata_sandi_lama: z.string().optional().nullable(),
    kata_sandi_baru: z
      .string()
      .min(8, 'Kata sandi baru minimal 8 karakter agar akun aman.')
      .max(100, 'Kata sandi baru maksimal 100 karakter.')
      .optional()
      .nullable()
      .or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    const newPassword = data.kata_sandi_baru ?? '';
    const oldPassword = data.kata_sandi_lama ?? '';
    if (newPassword.length > 0 && oldPassword.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['kata_sandi_lama'],
        message: 'Masukkan kata sandi lama untuk mengganti kata sandi.',
      });
    }
  });

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
