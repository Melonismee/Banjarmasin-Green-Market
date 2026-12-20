import { Hono, type MiddlewareHandler } from 'hono';
import { createdResponse, okResponse, paginatedResponse } from '../lib/api-response';
import { NotFoundError, UnauthorizedError, ValidationError } from '../lib/app-error';
import { parseWithIndonesianErrors } from '../lib/validation';
import { requireAuth } from '../middleware/auth.middleware';
import { requireVerifiedSeller } from '../middleware/verified-seller.middleware';
import { orderService as defaultOrderService, type OrderService } from '../services/order.service';
import type { AppEnv } from '../types/hono';
import {
  agreeOrderSchema,
  cancelOrderSchema,
  createOrderSchema,
  listOrdersQuerySchema,
} from '../validators/order.schema';

async function readJsonSafely(req: Request, allowEmpty = false): Promise<unknown> {
  const rawText = await req.text();
  if (!rawText.trim()) {
    if (allowEmpty) return {};
    throw new ValidationError(
      { body: ['Data JSON wajib dikirim.'] },
      'Format data yang dikirim tidak valid.'
    );
  }
  try {
    return JSON.parse(rawText);
  } catch {
    throw new ValidationError(
      { body: ['Format data JSON tidak valid.'] },
      'Format data yang dikirim tidak valid.'
    );
  }
}

export interface OrderRoutesDeps {
  service?: OrderService;
  authMiddleware?: MiddlewareHandler<AppEnv>;
}

export function createOrderRoutes(deps: OrderRoutesDeps = {}) {
  const service = deps.service ?? defaultOrderService;
  const authMw = deps.authMiddleware ?? requireAuth;

  const router = new Hono<AppEnv>();

  // Buyer & Shared order routes
  router.use('/orders', authMw);
  router.use('/orders/*', authMw);

  // Seller order routes
  router.use('/seller/orders', authMw, requireVerifiedSeller);
  router.use('/seller/orders/*', authMw, requireVerifiedSeller);

  // GET /api/v1/orders
  router.get('/orders', async (c) => {
    const user = c.get('user');
    if (!user) throw new UnauthorizedError();

    const query = parseWithIndonesianErrors(listOrdersQuerySchema, {
      status: c.req.query('status') || undefined,
      q: c.req.query('q') || undefined,
      page: c.req.query('page') || undefined,
      per_page: c.req.query('per_page') || undefined,
    });

    const { items, meta } = await service.listBuyerOrders(user, query);
    return paginatedResponse(c, items, meta, 'Daftar pesanan berhasil dimuat.');
  });

  // POST /api/v1/orders
  router.post('/orders', async (c) => {
    const user = c.get('user');
    if (!user) throw new UnauthorizedError();

    const body = await readJsonSafely(c.req.raw);
    const input = parseWithIndonesianErrors(createOrderSchema, body);
    const created = await service.createOrder(user, input);
    return createdResponse(c, created, 'Pengajuan pesanan berhasil dikirim ke penjual.');
  });

  // GET /api/v1/orders/:id
  router.get('/orders/:id', async (c) => {
    const user = c.get('user');
    if (!user) throw new UnauthorizedError();

    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundError('Pesanan tidak ditemukan.');
    }

    const order = await service.getOrderById(user, id);
    return okResponse(c, order, 'Detail pesanan berhasil dimuat.');
  });

  // PATCH /api/v1/orders/:id/confirm-received
  router.patch('/orders/:id/confirm-received', async (c) => {
    const user = c.get('user');
    if (!user) throw new UnauthorizedError();

    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundError('Pesanan tidak ditemukan.');
    }

    const updated = await service.confirmReceived(user, id);
    return okResponse(
      c,
      updated,
      'Penerimaan pesanan berhasil dikonfirmasi. Anda kini dapat memberikan ulasan produk.'
    );
  });

  // PATCH /api/v1/orders/:id/cancel
  router.patch('/orders/:id/cancel', async (c) => {
    const user = c.get('user');
    if (!user) throw new UnauthorizedError();

    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundError('Pesanan tidak ditemukan.');
    }

    const body = await readJsonSafely(c.req.raw, true);
    const input = parseWithIndonesianErrors(cancelOrderSchema, body);
    const updated = await service.cancelOrder(user, id, input.alasan);
    return okResponse(c, updated, 'Pesanan berhasil dibatalkan dan stok produk dikembalikan.');
  });

  // GET /api/v1/seller/orders
  router.get('/seller/orders', async (c) => {
    const user = c.get('user');
    if (!user) throw new UnauthorizedError();

    const query = parseWithIndonesianErrors(listOrdersQuerySchema, {
      status: c.req.query('status') || undefined,
      q: c.req.query('q') || undefined,
      page: c.req.query('page') || undefined,
      per_page: c.req.query('per_page') || undefined,
    });

    const { items, meta } = await service.listSellerOrders(user, query);
    return c.json(
      {
        success: true,
        message: 'Daftar pesanan masuk berhasil dimuat.',
        data: items,
        meta,
      },
      200
    );
  });

  // PATCH /api/v1/seller/orders/:id/agree
  router.patch('/seller/orders/:id/agree', async (c) => {
    const user = c.get('user');
    if (!user) throw new UnauthorizedError();

    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundError('Pesanan tidak ditemukan.');
    }

    const body = await readJsonSafely(c.req.raw);
    const input = parseWithIndonesianErrors(agreeOrderSchema, body);
    const updated = await service.agreeOrder(user, id, input);
    return okResponse(
      c,
      updated,
      'Pesanan berhasil disepakati. Pembeli telah diberi tahu titik temu dan jadwalnya.'
    );
  });

  // PATCH /api/v1/seller/orders/:id/dispatch
  router.patch('/seller/orders/:id/dispatch', async (c) => {
    const user = c.get('user');
    if (!user) throw new UnauthorizedError();

    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundError('Pesanan tidak ditemukan.');
    }

    const updated = await service.dispatchOrder(user, id);
    return okResponse(c, updated, 'Status pesanan diperbarui menjadi Diambil / Dikirim.');
  });

  return router;
}
