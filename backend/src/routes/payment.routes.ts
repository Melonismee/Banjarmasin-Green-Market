import { Hono, type MiddlewareHandler } from 'hono';
import { createdResponse, okResponse } from '../lib/api-response';
import { NotFoundError, UnauthorizedError, ValidationError } from '../lib/app-error';
import { parseWithIndonesianErrors } from '../lib/validation';
import { requireAuth } from '../middleware/auth.middleware';
import {
  paymentService as defaultService,
  type PaymentService,
} from '../services/payment.service';
import type { AppEnv } from '../types/hono';
import {
  initiatePaymentSchema,
  internalWebhookSchema,
  midtransWebhookSchema,
} from '../validators/payment.schema';

async function readJsonSafely(req: Request, allowEmpty = false): Promise<unknown> {
  const raw = await req.text();
  if (!raw.trim()) {
    if (allowEmpty) return {};
    throw new ValidationError(
      { body: ['Data JSON wajib dikirim.'] },
      'Format data yang dikirim tidak valid.'
    );
  }
  try {
    return JSON.parse(raw);
  } catch {
    throw new ValidationError(
      { body: ['Format data JSON tidak valid.'] },
      'Format data yang dikirim tidak valid.'
    );
  }
}

export interface PaymentRoutesDeps {
  service?: PaymentService;
  authMiddleware?: MiddlewareHandler<AppEnv>;
}

export function createPaymentRoutes(deps: PaymentRoutesDeps = {}) {
  const service = deps.service ?? defaultService;
  const authMw = deps.authMiddleware ?? requireAuth;

  const router = new Hono<AppEnv>();

  // GET /api/v1/payments/config (Publik — hanya mengembalikan mode & client key publik, tanpa server key)
  router.get('/payments/config', (c) => {
    return okResponse(c, service.getGatewayConfig(), 'Konfigurasi gateway pembayaran.');
  });

  // GET /api/v1/orders/:id/payments
  router.get('/orders/:id/payments', authMw, async (c) => {
    const user = c.get('user');
    if (!user) throw new UnauthorizedError();

    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundError('Pesanan tidak ditemukan.');
    }

    const list = await service.listPayments(user, id);
    return okResponse(c, list, 'Riwayat pembayaran berhasil dimuat.');
  });

  // POST /api/v1/orders/:id/payments
  router.post('/orders/:id/payments', authMw, async (c) => {
    const user = c.get('user');
    if (!user) throw new UnauthorizedError();

    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundError('Pesanan tidak ditemukan.');
    }

    const body = await readJsonSafely(c.req.raw, true);
    const input = parseWithIndonesianErrors(initiatePaymentSchema, body);
    const created = await service.initiatePayment(user, id, input);
    const message =
      created.mode === 'midtrans_sandbox' || created.mode === 'midtrans_production'
        ? 'Transaksi Midtrans berhasil dibuat. Buka halaman pembayaran untuk menyelesaikan simulasi.'
        : 'Transaksi pembayaran sandbox berhasil dibuat. Selesaikan pembayaran melalui gateway.';

    return createdResponse(c, created, message);
  });

  // POST /api/v1/orders/:id/payments/sync — Cek & verifikasi status langsung ke Midtrans Core API
  router.post('/orders/:id/payments/sync', authMw, async (c) => {
    const user = c.get('user');
    if (!user) throw new UnauthorizedError();

    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundError('Pesanan tidak ditemukan.');
    }

    const result = await service.syncPaymentStatus(user, id);
    const message =
      result.payment.status_pembayaran === 'berhasil'
        ? 'Pembayaran telah diverifikasi lunas langsung dari Midtrans.'
        : result.payment.status_pembayaran === 'menunggu'
          ? 'Pembayaran masih menunggu penyelesaian di halaman Midtrans.'
          : `Status pembayaran diperbarui menjadi ${result.payment.status_pembayaran}.`;

    return okResponse(c, result, message);
  });

  // POST /api/v1/webhooks/payment — Mendukung payload resmi Midtrans (SHA-512) & format internal
  router.post('/webhooks/payment', async (c) => {
    const body = await readJsonSafely(c.req.raw);
    const isMidtransPayload =
      typeof body === 'object' &&
      body !== null &&
      'order_id' in body &&
      'transaction_status' in body;

    if (isMidtransPayload) {
      const input = parseWithIndonesianErrors(midtransWebhookSchema, body);
      const result = await service.handleMidtransWebhook(input);
      return okResponse(
        c,
        result.payment,
        'Notifikasi webhook Midtrans berhasil diverifikasi dan diproses.'
      );
    }

    const input = parseWithIndonesianErrors(internalWebhookSchema, body);
    const headerSignature =
      c.req.header('x-signature-key') || c.req.header('x-callback-token') || null;

    const updated = await service.handleWebhook(input, headerSignature);
    return okResponse(c, updated, 'Status pembayaran berhasil diperbarui.');
  });

  return router;
}
