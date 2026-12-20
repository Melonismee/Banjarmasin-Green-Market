import { z } from 'zod';
import { HANDOVER_METHODS, ORDER_STATUSES } from '../lib/enums';

export const createOrderSchema = z.object({
  id_penjual: z.coerce
    .number({ error: 'Pilih mitra penjual terlebih dahulu.' })
    .int('ID penjual tidak valid.')
    .positive('ID penjual tidak valid.'),
  catatan: z
    .string()
    .trim()
    .max(1000, 'Catatan pesanan maksimal 1000 karakter.')
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
  items: z
    .array(
      z.object({
        id_produk: z.coerce
          .number({ error: 'Produk tidak valid.' })
          .int('Produk tidak valid.')
          .positive('Produk tidak valid.'),
        jumlah: z.coerce
          .number({ error: 'Jumlah produk harus berupa angka.' })
          .finite('Jumlah produk tidak valid.')
          .positive('Jumlah produk minimal lebih dari 0.'),
      }),
      { error: 'Pilih minimal satu produk untuk diajukan.' }
    )
    .min(1, 'Pilih minimal satu produk untuk diajukan.'),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const listOrdersQuerySchema = z.object({
  status: z
    .union([z.enum(ORDER_STATUSES), z.literal('semua'), z.literal(''), z.undefined()])
    .transform((val) => (val && val !== 'semua' ? val : undefined)),
  q: z.string().trim().optional().default(''),
  page: z.coerce.number().int().min(1).default(1),
  per_page: z.coerce.number().int().min(1).max(50).default(8),
});

export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;

export const agreeOrderSchema = z.object({
  metode_serah: z.enum(HANDOVER_METHODS, {
    error: 'Pilih metode penyerahan (ambil sendiri atau dikirim penjual).',
  }),
  titik_temu: z
    .string({ error: 'Titik temu pengambilan wajib diisi.' })
    .trim()
    .min(5, 'Masukkan titik temu pengambilan yang jelas (minimal 5 karakter).')
    .max(500, 'Titik temu maksimal 500 karakter.'),
  jadwal_pengambilan: z
    .string({ error: 'Jadwal pengambilan wajib diisi.' })
    .trim()
    .refine((val) => !Number.isNaN(new Date(val).getTime()), {
      message: 'Format jadwal pengambilan tidak valid.',
    }),
  catatan: z
    .string()
    .trim()
    .max(1000, 'Catatan maksimal 1000 karakter.')
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
});

export type AgreeOrderInput = z.infer<typeof agreeOrderSchema>;

export const cancelOrderSchema = z.object({
  alasan: z
    .string()
    .trim()
    .max(500, 'Alasan pembatalan maksimal 500 karakter.')
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
});

export type CancelOrderInput = z.infer<typeof cancelOrderSchema>;
