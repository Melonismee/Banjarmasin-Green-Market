import { z } from 'zod';

export const agreeOrderSchema = z.object({
  metode_serah: z.enum(['ambil_sendiri', 'dikirim_penjual'], {
    errorMap: () => ({ message: 'Pilih metode serah terima terlebih dahulu.' }),
  }),
  titik_temu: z
    .string()
    .trim()
    .min(8, 'Tuliskan alamat titik temu atau area pengiriman minimal 8 karakter.')
    .max(255, 'Alamat titik temu maksimal 255 karakter.'),
  jadwal_pengambilan: z
    .string()
    .trim()
    .min(1, 'Tentukan tanggal dan jam pengambilan atau pengiriman.'),
  catatan: z
    .string()
    .trim()
    .max(400, 'Catatan maksimal 400 karakter.')
    .optional()
    .or(z.literal('')),
});

export const reviewSchema = z.object({
  rating: z.coerce
    .number({ invalid_type_error: 'Pilih penilaian bintang 1 sampai 5.' })
    .int('Penilaian harus berupa bilangan bulat 1 sampai 5.')
    .min(1, 'Pilih minimal 1 bintang.')
    .max(5, 'Penilaian maksimal 5 bintang.'),
  komentar: z
    .string()
    .trim()
    .max(500, 'Ulasan maksimal 500 karakter.')
    .optional()
    .or(z.literal('')),
});
