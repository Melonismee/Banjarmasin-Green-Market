import { z } from 'zod';

export const decideVerificationSchema = z
  .object({
    keputusan: z.enum(['disetujui', 'ditolak'], {
      error: 'Keputusan verifikasi harus "disetujui" atau "ditolak".',
    }),
    catatan: z
      .union([z.string(), z.null(), z.undefined()])
      .transform((val) => (typeof val === 'string' ? val.trim() : ''))
      .refine((val) => val.length <= 1000, {
        message: 'Catatan maksimal 1000 karakter.',
      }),
  })
  .superRefine((data, ctx) => {
    if (data.keputusan === 'ditolak' && data.catatan.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['catatan'],
        message: 'Alasan penolakan wajib diisi agar calon penjual mengetahui perbaikannya.',
      });
    }
  });

export type DecideVerificationInput = z.infer<typeof decideVerificationSchema>;

export const moderateProductSchema = z
  .object({
    keputusan: z.enum(['tayang', 'perlu_perbaikan', 'ditolak'], {
      error: 'Keputusan kurasi harus "tayang", "perlu_perbaikan", atau "ditolak".',
    }),
    catatan_verifikasi: z
      .union([z.string(), z.null(), z.undefined()])
      .transform((val) => (typeof val === 'string' ? val.trim() : ''))
      .refine((val) => val.length <= 1000, {
        message: 'Catatan pemeriksaan maksimal 1000 karakter.',
      }),
  })
  .superRefine((data, ctx) => {
    if (data.keputusan !== 'tayang' && data.catatan_verifikasi.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['catatan_verifikasi'],
        message: 'Catatan pemeriksaan wajib diisi ketika meminta perbaikan atau menolak produk.',
      });
    }
  });

export type ModerateProductInput = z.infer<typeof moderateProductSchema>;

export const adminDashboardQuerySchema = z.object({
  periode: z.enum(['semua', 'bulan_ini']).default('semua'),
  bulan: z.coerce.number().int().min(1).max(12).optional(),
  tahun: z.coerce.number().int().min(2020).max(2100).optional(),
});

export type AdminDashboardQuery = z.infer<typeof adminDashboardQuerySchema>;

export const adminVerificationsQuerySchema = z.object({
  status: z.enum(['menunggu', 'disetujui', 'ditolak', 'semua']).default('menunggu'),
  q: z.string().trim().optional().default(''),
});

export type AdminVerificationsQuery = z.infer<typeof adminVerificationsQuerySchema>;

export const adminProductsQuerySchema = z.object({
  status: z
    .enum(['draft', 'menunggu_verifikasi', 'tayang', 'perlu_perbaikan', 'ditolak', 'nonaktif', 'semua'])
    .default('menunggu_verifikasi'),
  q: z.string().trim().optional().default(''),
});

export type AdminProductsQuery = z.infer<typeof adminProductsQuerySchema>;
