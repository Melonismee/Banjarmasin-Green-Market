import { Hono, type MiddlewareHandler } from 'hono';
import { z } from 'zod';
import { okResponse } from '../lib/api-response';
import { UnauthorizedError } from '../lib/app-error';
import { parseWithIndonesianErrors } from '../lib/validation';
import { requireAuth } from '../middleware/auth.middleware';
import { requireVerifiedSeller } from '../middleware/verified-seller.middleware';
import {
  sellerDashboardService as defaultService,
  type SellerDashboardService,
} from '../services/seller-dashboard.service';
import type { AppEnv } from '../types/hono';

const dashboardQuerySchema = z.object({
  bulan: z.coerce.number().int().min(1).max(12).optional(),
  tahun: z.coerce.number().int().min(2020).max(2100).optional(),
});

export interface SellerDashboardRoutesDeps {
  service?: SellerDashboardService;
  authMiddleware?: MiddlewareHandler<AppEnv>;
}

export function createSellerDashboardRoutes(deps: SellerDashboardRoutesDeps = {}) {
  const service = deps.service ?? defaultService;
  const authMw = deps.authMiddleware ?? requireAuth;

  const router = new Hono<AppEnv>();

  // GET /api/v1/seller/dashboard (Penjual Terverifikasi)
  router.get('/seller/dashboard', authMw, requireVerifiedSeller, async (c) => {
    const seller = c.get('user')?.profil_penjual;
    if (!seller) throw new UnauthorizedError();

    const query = parseWithIndonesianErrors(dashboardQuerySchema, {
      bulan: c.req.query('bulan') || undefined,
      tahun: c.req.query('tahun') || undefined,
    });

    const data = await service.getDashboard(seller, query);
    return okResponse(c, data, 'Ringkasan dasbor penjual berhasil dimuat.');
  });

  return router;
}
