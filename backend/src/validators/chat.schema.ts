import { z } from 'zod';

export const startConversationSchema = z.object({
  id_penjual: z.coerce
    .number({ error: 'Pilih mitra penjual terlebih dahulu.' })
    .int('ID penjual tidak valid.')
    .positive('ID penjual tidak valid.'),
  id_produk: z
    .union([z.coerce.number().int().positive(), z.null(), z.literal('')])
    .optional()
    .transform((val) => (typeof val === 'number' ? val : null)),
});

export type StartConversationInput = z.infer<typeof startConversationSchema>;

export const sendMessageSchema = z.object({
  isi_pesan: z
    .string({ error: 'Tuliskan isi pesan terlebih dahulu.' })
    .trim()
    .min(1, 'Tuliskan isi pesan terlebih dahulu.')
    .max(2000, 'Pesan maksimal 2000 karakter.'),
});

export type SendMessageInput = z.infer<typeof sendMessageSchema>;

export const messagesQuerySchema = z.object({
  after_id: z
    .union([z.coerce.number().int().positive(), z.literal(''), z.undefined()])
    .transform((val) => (typeof val === 'number' ? val : undefined)),
});

export type MessagesQuery = z.infer<typeof messagesQuerySchema>;
