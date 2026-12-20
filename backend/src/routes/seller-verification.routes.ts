import { Hono, type MiddlewareHandler } from 'hono';
import { createdResponse, okResponse } from '../lib/api-response';
import { NotFoundError, UnauthorizedError, ValidationError } from '../lib/app-error';
import { getMimeTypeFromPath } from '../lib/storage';
import { parseWithIndonesianErrors } from '../lib/validation';
import { requireAuth } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';
import {
  sellerVerificationService as defaultService,
  type SellerVerificationService,
} from '../services/seller-verification.service';
import type { AppEnv } from '../types/hono';
import { sellerVerificationSubmitSchema } from '../validators/seller.schema';

export interface SellerVerificationRoutesDeps {
  service?: SellerVerificationService;
  authMiddleware?: MiddlewareHandler<AppEnv>;
}

function getStringField(formData: FormData, key: string): string | undefined {
  const value = formData.get(key);
  return typeof value === 'string' ? value : undefined;
}

export function createSellerVerificationRoutes(deps: SellerVerificationRoutesDeps = {}) {
  const service = deps.service ?? defaultService;
  const authMw = deps.authMiddleware ?? requireAuth;

  const router = new Hono<AppEnv>();

  // GET /api/v1/seller/verification — Cek status & riwayat verifikasi penjual
  router.get('/seller/verification', authMw, requireRole('pembeli', 'penjual'), async (c) => {
    const user = c.get('user');
    if (!user) {
      throw new UnauthorizedError();
    }

    const result = await service.getStatus(user.id_pengguna);
    return okResponse(c, result, 'Status verifikasi penjual berhasil diambil.');
  });

  // POST /api/v1/seller/verification — Ajukan / ajukan ulang verifikasi penjual (multipart/form-data)
  router.post('/seller/verification', authMw, requireRole('pembeli', 'penjual'), async (c) => {
    const user = c.get('user');
    if (!user) {
      throw new UnauthorizedError();
    }

    let formData: FormData;
    try {
      formData = await c.req.formData();
    } catch {
      throw new ValidationError(
        { body: ['Gunakan format multipart/form-data saat mengunggah dokumen verifikasi.'] },
        'Format data unggahan tidak valid.'
      );
    }

    const input = parseWithIndonesianErrors(sellerVerificationSubmitSchema, {
      nama_usaha: getStringField(formData, 'nama_usaha'),
      jenis_usaha: getStringField(formData, 'jenis_usaha'),
      deskripsi_usaha: getStringField(formData, 'deskripsi_usaha'),
      kecamatan: getStringField(formData, 'kecamatan'),
      alamat: getStringField(formData, 'alamat'),
      latitude: getStringField(formData, 'latitude'),
      longitude: getStringField(formData, 'longitude'),
    });

    const rawDoc = formData.get('dokumen_identitas');
    const documentFile = rawDoc instanceof File ? rawDoc : null;

    const result = await service.submit(user, input, documentFile);
    return createdResponse(
      c,
      result,
      'Pengajuan verifikasi penjual berhasil dikirim dan menunggu pemeriksaan admin.'
    );
  });

  // GET /api/v1/verifications/:id/document — Unduh/lihat dokumen identitas privat (pemilik & admin saja)
  router.get('/verifications/:id/document', authMw, async (c) => {
    const user = c.get('user');
    if (!user) {
      throw new UnauthorizedError();
    }

    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundError('Dokumen verifikasi tidak ditemukan.');
    }

    const { absolutePath } = await service.getAuthorizedDocumentPath(user, id);
    const file = Bun.file(absolutePath);
    if (!(await file.exists())) {
      throw new NotFoundError('Berkas dokumen verifikasi tidak ditemukan di server.');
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

  return router;
}
