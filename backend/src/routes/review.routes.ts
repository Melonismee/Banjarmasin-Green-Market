import { Hono, type MiddlewareHandler } from 'hono';
import { createdResponse, okResponse } from '../lib/api-response';
import { NotFoundError, UnauthorizedError, ValidationError } from '../lib/app-error';
import { parseWithIndonesianErrors } from '../lib/validation';
import { requireAuth } from '../middleware/auth.middleware';
import {
  reviewService as defaultReviewService,
  type ReviewService,
} from '../services/review.service';
import type { AppEnv } from '../types/hono';
import { createReviewSchema } from '../validators/review.schema';

async function readJsonSafely(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new ValidationError(
      { body: ['Format data JSON tidak valid.'] },
      'Format data yang dikirim tidak valid.'
    );
  }
}

export interface ReviewRoutesDeps {
  service?: ReviewService;
  authMiddleware?: MiddlewareHandler<AppEnv>;
}

export function createReviewRoutes(deps: ReviewRoutesDeps = {}) {
  const service = deps.service ?? defaultReviewService;
  const authMw = deps.authMiddleware ?? requireAuth;

  const router = new Hono<AppEnv>();

  // GET /api/v1/products/:id/reviews (Publik)
  router.get('/products/:id/reviews', async (c) => {
    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundError('Produk tidak ditemukan.');
    }

    const reviews = await service.getProductReviews(id);
    return okResponse(c, reviews, 'Ulasan produk berhasil diambil.');
  });

  // POST /api/v1/order-items/:id_item/review (Pembeli pemilik pesanan selesai)
  router.post('/order-items/:id_item/review', authMw, async (c) => {
    const user = c.get('user');
    if (!user) throw new UnauthorizedError();

    const idItem = Number(c.req.param('id_item'));
    if (!Number.isInteger(idItem) || idItem <= 0) {
      throw new NotFoundError('Item pesanan tidak ditemukan.');
    }

    const body = await readJsonSafely(c.req.raw);
    const input = parseWithIndonesianErrors(createReviewSchema, body);
    const created = await service.submitReview(user, idItem, input);

    return createdResponse(
      c,
      created,
      'Terima kasih, ulasan Anda telah tersimpan dan tampil di halaman produk.'
    );
  });

  return router;
}
