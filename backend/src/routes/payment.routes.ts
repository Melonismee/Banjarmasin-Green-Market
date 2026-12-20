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
import { initiatePaymentSchema, paymentWebhookSchema } from '../validators/payment.schema';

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
    return createdResponse(
      c,
      created,
      'Transaksi pembayaran sandbox berhasil dibuat. Selesaikan pembayaran melalui gateway.'
    );
  });

  // POST /api/v1/webhooks/payment (Publik + verifikasi signature key)
  router.post('/webhooks/payment', async (c) => {
    const body = await readJsonSafely(c.req.raw);
    const input = parseWithIndonesianErrors(paymentWebhookSchema, body);
    const headerSignature =
      c.req.header('x-signature-key') || c.req.header('x-callback-token') || null;

    const updated = await service.handleWebhook(input, headerSignature);
    return okResponse(c, updated, 'Status pembayaran berhasil diperbarui.');
  });

  return router;
}
