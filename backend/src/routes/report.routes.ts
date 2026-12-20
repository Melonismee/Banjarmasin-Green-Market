import { Hono, type MiddlewareHandler } from 'hono';
import { createdResponse, okResponse } from '../lib/api-response';
import { NotFoundError, UnauthorizedError, ValidationError } from '../lib/app-error';
import { getMimeTypeFromPath } from '../lib/storage';
import { parseWithIndonesianErrors } from '../lib/validation';
import { requireAuth } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';
import {
  reportService as defaultService,
  type ReportService,
} from '../services/report.service';
import type { AppEnv } from '../types/hono';
import {
  adminReportsQuerySchema,
  createReportSchema,
  updateReportSchema,
} from '../validators/report.schema';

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

function getStringField(formData: FormData, key: string): string | undefined {
  const value = formData.get(key);
  return typeof value === 'string' ? value : undefined;
}

export interface ReportRoutesDeps {
  service?: ReportService;
  authMiddleware?: MiddlewareHandler<AppEnv>;
}

export function createReportRoutes(deps: ReportRoutesDeps = {}) {
  const service = deps.service ?? defaultService;
  const authMw = deps.authMiddleware ?? requireAuth;

  const router = new Hono<AppEnv>();

  // Buyer/member report endpoints
  router.get('/reports', authMw, async (c) => {
    const user = c.get('user');
    if (!user) throw new UnauthorizedError();

    const list = await service.getMyReports(user.id_pengguna);
    return okResponse(c, list, 'Daftar laporan Anda berhasil dimuat.');
  });

  router.post('/reports', authMw, async (c) => {
    const user = c.get('user');
    if (!user) throw new UnauthorizedError();

    let formData: FormData;
    try {
      formData = await c.req.formData();
    } catch {
      throw new ValidationError(
        { body: ['Gunakan format multipart/form-data saat mengirim laporan.'] },
        'Format data unggahan tidak valid.'
      );
    }

    const input = parseWithIndonesianErrors(createReportSchema, {
      id_produk: getStringField(formData, 'id_produk'),
      id_pesanan: getStringField(formData, 'id_pesanan'),
      jenis_masalah: getStringField(formData, 'jenis_masalah'),
      deskripsi: getStringField(formData, 'deskripsi'),
    });

    const rawFile = formData.get('foto_bukti');
    const evidenceFile = rawFile instanceof File ? rawFile : null;

    const created = await service.createReport(user, input, evidenceFile);
    return createdResponse(
      c,
      created,
      'Laporan ketidaksesuaian berhasil dikirim dan akan ditinjau oleh admin.'
    );
  });

  // Private evidence access (reporter & admin only)
  router.get('/reports/:id/evidence', authMw, async (c) => {
    const user = c.get('user');
    if (!user) throw new UnauthorizedError();

    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundError('Foto bukti laporan tidak ditemukan.');
    }

    const { absolutePath } = await service.getAuthorizedEvidencePath(user, id);
    const file = Bun.file(absolutePath);
    if (!(await file.exists())) {
      throw new NotFoundError('Berkas foto bukti tidak ditemukan di server.');
    }

    return new Response(file, {
      status: 200,
      headers: {
        'Content-Type': getMimeTypeFromPath(absolutePath),
        'Content-Disposition': 'inline',
        'Cache-Control': 'private, no-store',
      },
    });
  });

  // Admin report moderation endpoints
  router.get('/admin/reports', authMw, requireRole('admin'), async (c) => {
    const query = parseWithIndonesianErrors(adminReportsQuerySchema, {
      status: c.req.query('status') || undefined,
      q: c.req.query('q') || undefined,
    });

    const list = await service.getAdminReports(query);
    return okResponse(c, list, 'Daftar laporan ketidaksesuaian berhasil diambil.');
  });

  router.patch('/admin/reports/:id', authMw, requireRole('admin'), async (c) => {
    const admin = c.get('user');
    if (!admin) throw new UnauthorizedError();

    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundError('Laporan tidak ditemukan.');
    }

    const body = await readJsonSafely(c.req.raw);
    const input = parseWithIndonesianErrors(updateReportSchema, body);
    const updated = await service.updateReport(id, admin.id_pengguna, input);

    return okResponse(c, updated, 'Status laporan berhasil diperbarui.');
  });

  return router;
}
