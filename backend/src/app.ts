import { resolve } from 'node:path';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { ZodError } from 'zod';
import { env, getAllowedOrigins } from './config/env';
import { checkDatabaseConnection } from './db/client';
import { errorResponse, okResponse } from './lib/api-response';
import { AppError } from './lib/app-error';
import { getMimeTypeFromPath, resolveSafePath } from './lib/storage';
import { formatZodErrors } from './lib/validation';
import { createAdminRoutes, type AdminRoutesDeps } from './routes/admin.routes';
import { createAuthRoutes, type AuthRoutesDeps } from './routes/auth.routes';
import { createCatalogRoutes, type CatalogRoutesDeps } from './routes/catalog.routes';
import { createChatRoutes, type ChatRoutesDeps } from './routes/chat.routes';
import {
  createNotificationRoutes,
  type NotificationRoutesDeps,
} from './routes/notification.routes';
import { createOrderRoutes, type OrderRoutesDeps } from './routes/order.routes';
import { createPaymentRoutes, type PaymentRoutesDeps } from './routes/payment.routes';
import { createReportRoutes, type ReportRoutesDeps } from './routes/report.routes';
import { createReviewRoutes, type ReviewRoutesDeps } from './routes/review.routes';
import {
  createSellerDashboardRoutes,
  type SellerDashboardRoutesDeps,
} from './routes/seller-dashboard.routes';
import {
  createSellerProductRoutes,
  type SellerProductRoutesDeps,
} from './routes/seller-product.routes';
import {
  createSellerVerificationRoutes,
  type SellerVerificationRoutesDeps,
} from './routes/seller-verification.routes';
import type { AppEnv } from './types/hono';

export interface AppDeps {
  auth?: AuthRoutesDeps;
  sellerVerification?: SellerVerificationRoutesDeps;
  sellerProduct?: SellerProductRoutesDeps;
  sellerDashboard?: SellerDashboardRoutesDeps;
  catalog?: CatalogRoutesDeps;
  chat?: ChatRoutesDeps;
  order?: OrderRoutesDeps;
  payment?: PaymentRoutesDeps;
  review?: ReviewRoutesDeps;
  report?: ReportRoutesDeps;
  notification?: NotificationRoutesDeps;
  admin?: AdminRoutesDeps;
}

export function createApp(deps: AppDeps = {}) {
  const app = new Hono<AppEnv>();

  const allowedOrigins = getAllowedOrigins();

  app.use('*', logger());
  app.use(
    '/api/*',
    cors({
      origin: (origin) => {
        if (!origin) return allowedOrigins[0] ?? '*';
        const normalized = origin.replace(/\/$/, '');
        return allowedOrigins.includes(normalized) ? origin : '';
      },
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Authorization', 'Content-Type', 'Accept'],
      exposeHeaders: ['Content-Length'],
      credentials: true,
      maxAge: 600,
    })
  );

  // Berkas publik (hanya folder products — dokumen verifikasi & bukti laporan tetap privat!)
  app.get('/storage/products/:filename', async (c) => {
    const filename = c.req.param('filename');
    if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
      return errorResponse(c, 'Lokasi berkas tidak valid.', 400);
    }

    const baseDir = resolve(env.STORAGE_PUBLIC_DIR);
    const filePath = resolveSafePath(baseDir, `products/${filename}`);
    const file = Bun.file(filePath);

    if (!(await file.exists())) {
      return errorResponse(c, 'Berkas tidak ditemukan.', 404);
    }

    return new Response(file, {
      status: 200,
      headers: {
        'Content-Type': getMimeTypeFromPath(filePath),
        'Cache-Control': 'public, max-age=86400',
      },
    });
  });

  // Grup API v1
  const api = new Hono<AppEnv>();

  api.get('/health', (c) =>
    okResponse(
      c,
      {
        status: 'ok',
        runtime: `bun ${Bun.version}`,
        service: env.APP_NAME,
        timezone: env.APP_TIMEZONE,
        timestamp: new Date().toISOString(),
      },
      'Layanan Backend Banjarmasin Green Market berjalan normal.'
    )
  );

  api.get('/health/db', async (c) => {
    const dbStatus = await checkDatabaseConnection();
    if (!dbStatus.ok) {
      return errorResponse(
        c,
        'Backend berjalan, namun koneksi database PostgreSQL belum tersedia.',
        503,
        { database: [dbStatus.error ?? 'Koneksi database gagal.'] }
      );
    }

    return okResponse(
      c,
      { status: 'ok', database: 'connected', latency_ms: dbStatus.latencyMs },
      'Koneksi database PostgreSQL aktif.'
    );
  });

  // Modul 1 — Autentikasi & Profil (FR-01)
  api.route('/', createAuthRoutes(deps.auth));

  // Modul 2 — Verifikasi Penjual (FR-02)
  api.route('/', createSellerVerificationRoutes(deps.sellerVerification));

  // Modul 3 — Kelola Produk Penjual (FR-03)
  api.route('/', createSellerProductRoutes(deps.sellerProduct));

  // Modul 4 — Katalog Publik (FR-04)
  api.route('/', createCatalogRoutes(deps.catalog));

  // Modul 5 — Komunikasi / Chat Negosiasi (FR-05)
  api.route('/', createChatRoutes(deps.chat));

  // Modul 6 — Pemesanan & Transaksi (FR-06)
  api.route('/', createOrderRoutes(deps.order));

  // Modul 7 — Pembayaran Sandbox & Webhook (FR-07)
  api.route('/', createPaymentRoutes(deps.payment));

  // Modul 8 — Rating & Ulasan (FR-08)
  api.route('/', createReviewRoutes(deps.review));

  // Modul 9 — Dashboard Penjual (FR-09)
  api.route('/', createSellerDashboardRoutes(deps.sellerDashboard));

  // Modul 10a — Admin Verifikasi, Kurasi Produk & Dasbor (FR-02, FR-10)
  api.route('/', createAdminRoutes(deps.admin));

  // Modul 10b — Laporan Ketidaksesuaian (FR-12)
  api.route('/', createReportRoutes(deps.report));

  // Modul 11 — Notifikasi (FR-11)
  api.route('/', createNotificationRoutes(deps.notification));

  app.route('/api/v1', api);

  app.notFound((c) => errorResponse(c, 'Endpoint atau halaman API tidak ditemukan.', 404));

  app.onError((err, c) => {
    if (err instanceof AppError) {
      const status = err.status as 400 | 401 | 403 | 404 | 409 | 422 | 500 | 503;
      return errorResponse(c, err.message, status, err.errors);
    }

    if (err instanceof ZodError) {
      return errorResponse(
        c,
        'Data yang dikirim belum lengkap atau tidak valid.',
        422,
        formatZodErrors(err)
      );
    }

    console.error('[Unhandled Error]', err);
    return errorResponse(
      c,
      'Terjadi gangguan pada server. Silakan coba beberapa saat lagi.',
      500
    );
  });

  return app;
}

export const app = createApp();
