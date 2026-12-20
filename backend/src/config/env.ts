import { z } from 'zod';

const envSchema = z.object({
  APP_NAME: z.string().default('Banjarmasin Green Market API'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(8000),
  APP_URL: z.string().url().default('http://localhost:8000'),
  APP_TIMEZONE: z.string().default('Asia/Makassar'),
  FRONTEND_URL: z.string().default('http://localhost:3000'),

  DATABASE_URL: z
    .string()
    .min(1)
    .default('postgres://postgres:password@127.0.0.1:5432/banjarmasin_green_market'),

  TOKEN_EXPIRES_DAYS: z.coerce.number().int().positive().default(7),

  STORAGE_PUBLIC_DIR: z.string().default('./storage/public'),
  STORAGE_PRIVATE_DIR: z.string().default('./storage/private'),

  PAYMENT_GATEWAY_PROVIDER: z.enum(['midtrans', 'xendit']).default('midtrans'),
  PAYMENT_GATEWAY_IS_PRODUCTION: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  PAYMENT_GATEWAY_SERVER_KEY: z.string().default(''),
  PAYMENT_GATEWAY_CLIENT_KEY: z.string().default(''),

  MAIL_MODE: z.enum(['log', 'brevo']).default('log'),
  BREVO_API_KEY: z.string().default(''),
  MAIL_FROM_ADDRESS: z.string().default('noreply@banjarmasingreenmarket.id'),
  MAIL_FROM_NAME: z.string().default('Banjarmasin Green Market'),
});

export type Env = z.infer<typeof envSchema>;

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Konfigurasi environment backend tidak valid:', parsed.error.flatten().fieldErrors);
  throw new Error('Variabel lingkungan (.env) backend belum lengkap atau tidak valid.');
}

export const env: Env = parsed.data;

export function getAllowedOrigins(): string[] {
  return env.FRONTEND_URL.split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);
}
