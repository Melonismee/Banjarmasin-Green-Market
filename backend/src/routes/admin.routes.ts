import { Hono, type MiddlewareHandler } from 'hono';
import { okResponse } from '../lib/api-response';
import { NotFoundError, UnauthorizedError, ValidationError } from '../lib/app-error';
import { parseWithIndonesianErrors } from '../lib/validation';
import { requireAuth } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';
import { adminService as defaultAdminService, type AdminService } from '../services/admin.service';
import type { AppEnv } from '../types/hono';
import {
  adminDashboardQuerySchema,
  adminProductsQuerySchema,
  adminVerificationsQuerySchema,
  decideVerificationSchema,
  moderateProductSchema,
} from '../validators/admin.schema';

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

export interface AdminRoutesDeps {
  service?: AdminService;
  authMiddleware?: MiddlewareHandler<AppEnv>;
}

export function createAdminRoutes(deps: AdminRoutesDeps = {}) {
  const service = deps.service ?? defaultAdminService;
  const authMw = deps.authMiddleware ?? requireAuth;

  const router = new Hono<AppEnv>();

  // GET /api/v1/admin/dashboard
  router.get('/admin/dashboard', authMw, requireRole('admin'), async (c) => {
    const query = parseWithIndonesianErrors(adminDashboardQuerySchema, {
      periode: c.req.query('periode') || undefined,
      bulan: c.req.query('bulan') || undefined,
      tahun: c.req.query('tahun') || undefined,
    });
    const data = await service.getDashboard(query);
    return okResponse(c, data, 'Ringkasan dasbor admin berhasil diambil.');
  });

  // GET /api/v1/admin/verifications
  router.get('/admin/verifications', authMw, requireRole('admin'), async (c) => {
    const query = parseWithIndonesianErrors(adminVerificationsQuerySchema, {
      status: c.req.query('status') || undefined,
      q: c.req.query('q') || undefined,
    });
    const list = await service.listVerifications(query);
    return okResponse(c, list, 'Antrean verifikasi penjual berhasil diambil.');
  });

  // PATCH /api/v1/admin/verifications/:id
  router.patch('/admin/verifications/:id', authMw, requireRole('admin'), async (c) => {
    const admin = c.get('user');
    if (!admin) throw new UnauthorizedError();

    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundError('Data pengajuan verifikasi tidak ditemukan.');
    }

    const body = await readJsonSafely(c.req.raw);
    const input = parseWithIndonesianErrors(decideVerificationSchema, body);
    const result = await service.decideVerification(id, admin.id_pengguna, input);

    const message =
      input.keputusan === 'disetujui'
        ? 'Penjual berhasil disetujui dan berstatus Terverifikasi.'
        : 'Pengajuan penjual ditolak dan notifikasi telah dikirim.';

    return okResponse(c, result, message);
  });

  // GET /api/v1/admin/products
  router.get('/admin/products', authMw, requireRole('admin'), async (c) => {
    const query = parseWithIndonesianErrors(adminProductsQuerySchema, {
      status: c.req.query('status') || undefined,
      q: c.req.query('q') || undefined,
    });
    const list = await service.listProducts(query);
    return okResponse(c, list, 'Daftar pemeriksaan produk berhasil diambil.');
  });

  // PATCH /api/v1/admin/products/:id/moderate
  router.patch('/admin/products/:id/moderate', authMw, requireRole('admin'), async (c) => {
    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundError('Produk tidak ditemukan.');
    }

    const body = await readJsonSafely(c.req.raw);
    const input = parseWithIndonesianErrors(moderateProductSchema, body);
    const result = await service.moderateProduct(id, input);

    const message =
      input.keputusan === 'tayang'
        ? 'Produk disetujui dan langsung tayang di katalog.'
        : 'Catatan pemeriksaan produk berhasil dikirim ke penjual.';

    return okResponse(c, result, message);
  });

  return router;
}
