import { z } from 'zod';

export const initiatePaymentSchema = z.object({
  metode_pembayaran: z
    .string()
    .trim()
    .min(2, 'Pilih metode pembayaran terlebih dahulu.')
    .max(30, 'Metode pembayaran tidak valid.')
    .default('qris'),
});

export type InitiatePaymentInput = z.infer<typeof initiatePaymentSchema>;

export const paymentWebhookSchema = z.object({
  id_transaksi_gateway: z
    .string({ error: 'ID transaksi gateway wajib disertakan.' })
    .trim()
    .min(3, 'ID transaksi gateway tidak valid.'),
  status_pembayaran: z.enum(['berhasil', 'gagal', 'kedaluwarsa'], {
    error: 'Status pembayaran webhook harus "berhasil", "gagal", atau "kedaluwarsa".',
  }),
  signature_key: z.string().optional(),
});

export type PaymentWebhookInput = z.infer<typeof paymentWebhookSchema>;
