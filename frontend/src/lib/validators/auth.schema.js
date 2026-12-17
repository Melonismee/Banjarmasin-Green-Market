import { z } from 'zod';

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Alamat email wajib diisi.')
    .email('Format alamat email belum valid.'),
  kata_sandi: z
    .string()
    .min(6, 'Kata sandi minimal 6 karakter.'),
});

export const registerSchema = z.object({
  nama: z
    .string()
    .trim()
    .min(2, 'Nama lengkap minimal 2 karakter.')
    .max(100, 'Nama lengkap maksimal 100 karakter.'),
  email: z
    .string()
    .trim()
    .min(1, 'Alamat email wajib diisi.')
    .email('Format alamat email belum valid.'),
  no_telepon: z
    .string()
    .trim()
    .max(20, 'Nomor telepon maksimal 20 karakter.')
    .optional()
    .or(z.literal('')),
  kecamatan: z.string().optional().or(z.literal('')),
  kata_sandi: z
    .string()
    .min(8, 'Kata sandi minimal 8 karakter agar akun aman.'),
});

export const profileSchema = z.object({
  nama: z
    .string()
    .trim()
    .min(2, 'Nama lengkap minimal 2 karakter.')
    .max(100, 'Nama lengkap maksimal 100 karakter.'),
  no_telepon: z
    .string()
    .trim()
    .max(20, 'Nomor telepon maksimal 20 karakter.')
    .optional()
    .or(z.literal('')),
  kecamatan: z.string().optional().or(z.literal('')),
});
