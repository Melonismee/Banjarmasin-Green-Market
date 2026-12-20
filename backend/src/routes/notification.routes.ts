import { Hono, type MiddlewareHandler } from 'hono';
import { z } from 'zod';
import { okResponse, paginatedResponse } from '../lib/api-response';
import { NotFoundError, UnauthorizedError } from '../lib/app-error';
import { parseWithIndonesianErrors } from '../lib/validation';
import { requireAuth } from '../middleware/auth.middleware';
import {
  notificationService as defaultService,
  type NotificationService,
} from '../services/notification.service';
import type { AppEnv } from '../types/hono';

const notificationsQuerySchema = z.object({
  filter: z.enum(['semua', 'belum_dibaca']).default('semua'),
  page: z.coerce.number().int().min(1).default(1),
  per_page: z.coerce.number().int().min(1).max(50).default(12),
});

export interface NotificationRoutesDeps {
  service?: NotificationService;
  authMiddleware?: MiddlewareHandler<AppEnv>;
}

export function createNotificationRoutes(deps: NotificationRoutesDeps = {}) {
  const service = deps.service ?? defaultService;
  const authMw = deps.authMiddleware ?? requireAuth;

  const router = new Hono<AppEnv>();

  router.use('/notifications', authMw);
  router.use('/notifications/*', authMw);

  // GET /api/v1/notifications
  router.get('/notifications', async (c) => {
    const user = c.get('user');
    if (!user) throw new UnauthorizedError();

    const query = parseWithIndonesianErrors(notificationsQuerySchema, {
      filter: c.req.query('filter') || undefined,
      page: c.req.query('page') || undefined,
      per_page: c.req.query('per_page') || undefined,
    });

    const { items, meta } = await service.list(user.id_pengguna, query);
    return paginatedResponse(c, items, meta, 'Daftar notifikasi berhasil dimuat.');
  });

  // GET /api/v1/notifications/unread-count
  router.get('/notifications/unread-count', async (c) => {
    const user = c.get('user');
    if (!user) throw new UnauthorizedError();

    const unreadCount = await service.getUnreadCount(user.id_pengguna);
    return okResponse(c, { unread_count: unreadCount }, 'OK');
  });

  // PATCH /api/v1/notifications/read-all (daftarkan sebelum :id/read)
  router.patch('/notifications/read-all', async (c) => {
    const user = c.get('user');
    if (!user) throw new UnauthorizedError();

    await service.markAllRead(user.id_pengguna);
    return okResponse(c, null, 'Semua notifikasi ditandai sudah dibaca.');
  });

  // PATCH /api/v1/notifications/:id/read
  router.patch('/notifications/:id/read', async (c) => {
    const user = c.get('user');
    if (!user) throw new UnauthorizedError();

    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundError('Notifikasi tidak ditemukan.');
    }

    const updated = await service.markRead(user.id_pengguna, id);
    return okResponse(c, updated, 'Notifikasi ditandai sudah dibaca.');
  });

  return router;
}
