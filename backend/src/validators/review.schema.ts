import { z } from 'zod';

export const createReviewSchema = z.object({
  rating: z.coerce
    .number({ error: 'Penilaian harus berupa angka 1 sampai 5.' })
    .int('Penilaian harus berupa bilangan bulat 1 sampai 5.')
    .min(1, 'Penilaian minimal 1 bintang.')
    .max(5, 'Penilaian maksimal 5 bintang.'),
  komentar: z
    .string()
    .trim()
    .max(1000, 'Komentar ulasan maksimal 1000 karakter.')
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
