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

export const internalWebhookSchema = z.object({
  id_transaksi_gateway: z
    .string({ error: 'ID transaksi gateway wajib disertakan.' })
    .trim()
    .min(3, 'ID transaksi gateway tidak valid.'),
  status_pembayaran: z.enum(['berhasil', 'gagal', 'kedaluwarsa'], {
    error: 'Status pembayaran webhook harus "berhasil", "gagal", atau "kedaluwarsa".',
  }),
  signature_key: z.string().optional(),
});

export type InternalWebhookInput = z.infer<typeof internalWebhookSchema>;

/**
 * Skema notifikasi resmi Midtrans HTTP Notification Webhook.
 * Ref: https://docs.midtrans.com/docs/https-notification-webhooks
 */
export const midtransWebhookSchema = z.object({
  order_id: z.string().trim().min(3),
  status_code: z.string().trim().min(1),
  gross_amount: z.union([z.string(), z.number()]).transform((v) => String(v)),
  signature_key: z.string().trim().min(1),
  transaction_status: z.string().trim().min(1),
  fraud_status: z.string().trim().optional(),
  payment_type: z.string().trim().optional(),
  transaction_id: z.string().trim().optional(),
  settlement_time: z.string().trim().optional(),
  transaction_time: z.string().trim().optional(),
});

export type MidtransWebhookInput = z.infer<typeof midtransWebhookSchema>;

export type PaymentWebhookPayload =
  | { kind: 'midtrans'; data: MidtransWebhookInput }
  | { kind: 'internal'; data: InternalWebhookInput };
