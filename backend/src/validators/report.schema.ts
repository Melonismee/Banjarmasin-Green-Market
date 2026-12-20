import { z } from 'zod';
import { REPORT_STATUSES, REPORT_TYPES } from '../lib/enums';

export const createReportSchema = z.object({
  id_produk: z.coerce
    .number({ error: 'Pilih produk yang ingin dilaporkan.' })
    .int('ID produk tidak valid.')
    .positive('Pilih produk yang ingin dilaporkan.'),
  id_pesanan: z
    .union([z.coerce.number().int().positive(), z.null(), z.literal('')])
    .optional()
    .transform((val) => (typeof val === 'number' ? val : null)),
  jenis_masalah: z.enum(REPORT_TYPES, {
    error: 'Pilih jenis ketidaksesuaian produk.',
  }),
  deskripsi: z
    .string({ error: 'Uraian laporan wajib diisi.' })
    .trim()
    .min(15, 'Jelaskan ketidaksesuaian minimal 15 karakter agar mudah ditindaklanjuti admin.')
    .max(2000, 'Uraian laporan maksimal 2000 karakter.'),
});

export type CreateReportInput = z.infer<typeof createReportSchema>;

export const adminReportsQuerySchema = z.object({
  status: z
    .union([z.enum(REPORT_STATUSES), z.literal('terbuka'), z.literal('semua'), z.literal('')])
    .optional()
    .transform((val) => (!val ? 'terbuka' : val)),
  q: z.string().trim().optional().default(''),
});

export type AdminReportsQuery = z.infer<typeof adminReportsQuerySchema>;

export const updateReportSchema = z.object({
  status_laporan: z.enum(['diproses', 'selesai', 'ditolak'], {
    error: 'Status tindak lanjut harus "diproses", "selesai", atau "ditolak".',
  }),
  catatan_admin: z
    .string({ error: 'Catatan tindak lanjut wajib diisi.' })
    .trim()
    .min(1, 'Catatan tindak lanjut admin wajib diisi.')
    .max(1000, 'Catatan admin maksimal 1000 karakter.'),
});

export type UpdateReportInput = z.infer<typeof updateReportSchema>;
