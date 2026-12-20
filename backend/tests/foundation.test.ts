import { describe, expect, it } from 'bun:test';
import { Hono } from 'hono';
import { z } from 'zod';
import { createApp } from '../src/app';
import { buildPaginationMeta, errorResponse, okResponse } from '../src/lib/api-response';
import { AppError, ConflictError } from '../src/lib/app-error';
import { resolveSafePath, validateUploadFile, MAX_UPLOAD_BYTES } from '../src/lib/storage';
import { extractBearerToken, generateAccessToken, hashToken } from '../src/lib/token';
import { formatZodErrors, parseWithIndonesianErrors } from '../src/lib/validation';
import { createAuthMiddleware, type ResolvedTokenSession } from '../src/middleware/auth.middleware';
import { requireRole } from '../src/middleware/role.middleware';
import { requireVerifiedSeller } from '../src/middleware/verified-seller.middleware';
import type { AppEnv } from '../src/types/hono';

function makeSession(overrides: Partial<ResolvedTokenSession['user']> = {}): ResolvedTokenSession {
  return {
    tokenId: 1,
    expiresAt: new Date(Date.now() + 60_000),
    user: {
      id_pengguna: 10,
      nama: 'Budi Santoso',
      email: 'pembeli1@demo.bgm.id',
      no_telepon: '081234567890',
      kecamatan: 'Banjarmasin Timur',
      peran: 'pembeli',
      status_akun: 'aktif',
      profil_penjual: null,
      ...overrides,
    },
  };
}

describe('Fondasi Backend Banjarmasin Green Market', () => {
  it('GET /api/v1/health mengembalikan envelope sukses standar', async () => {
    const app = createApp();
    const res = await app.request('/api/v1/health');
    expect(res.status).toBe(200);

    const json = (await res.json()) as {
      success: boolean;
      message: string;
      data: { status: string; runtime: string };
    };
    expect(json.success).toBe(true);
    expect(json.data.status).toBe('ok');
    expect(json.data.runtime).toContain('bun');
  });

  it('endpoint tidak dikenal mengembalikan 404 dengan envelope Bahasa Indonesia', async () => {
    const app = createApp();
    const res = await app.request('/api/v1/tidak-ada');
    expect(res.status).toBe(404);

    const json = (await res.json()) as { success: boolean; message: string };
    expect(json.success).toBe(false);
    expect(json.message.length).toBeGreaterThan(0);
  });

  it('CORS mengizinkan origin frontend default localhost:3000', async () => {
    const app = createApp();
    const res = await app.request('/api/v1/health', {
      headers: { Origin: 'http://localhost:3000' },
    });
    expect(res.headers.get('access-control-allow-origin')).toBe('http://localhost:3000');
  });

  it('opaque bearer token menghasilkan hash SHA-256 64 karakter hex', () => {
    const generated = generateAccessToken(7);
    expect(generated.plainToken.startsWith('bgm_')).toBe(true);
    expect(generated.tokenHash).toHaveLength(64);
    expect(hashToken(generated.plainToken)).toBe(generated.tokenHash);
    expect(extractBearerToken(`Bearer ${generated.plainToken}`)).toBe(generated.plainToken);
    expect(extractBearerToken('InvalidHeader')).toBeNull();
  });

  it('proteksi path traversal menolak akses keluar direktori storage', () => {
    expect(() => resolveSafePath('./storage/public', '../../.env')).toThrow(AppError);
    expect(resolveSafePath('./storage/public', 'products/foto.webp')).toContain('products');
  });

  it('validasi upload file menolak MIME ilegal dan ukuran > 5 MB', () => {
    const badMime = new File(['abc'], 'script.sh', { type: 'text/plain' });
    expect(() => validateUploadFile(badMime, ['image/jpeg', 'image/png'])).toThrow(AppError);

    const tooBig = new File([new Uint8Array(MAX_UPLOAD_BYTES + 1)], 'besar.jpg', {
      type: 'image/jpeg',
    });
    expect(() => validateUploadFile(tooBig, ['image/jpeg'])).toThrow(AppError);
  });

  it('buildPaginationMeta menghitung last_page dengan benar', () => {
    expect(buildPaginationMeta(1, 12, 45)).toEqual({
      current_page: 1,
      per_page: 12,
      total: 45,
      last_page: 4,
    });
    expect(buildPaginationMeta(1, 12, 0).last_page).toBe(1);
  });

  it('helper Zod menghasilkan pesan validasi Bahasa Indonesia', () => {
    const schema = z.object({
      email: z.string().email(),
      harga: z.number().min(0, 'Harga tidak boleh bernilai negatif.'),
    });

    expect(() => parseWithIndonesianErrors(schema, { email: 'salah', harga: -10 })).toThrow();

    const parsed = schema.safeParse({ email: 'salah', harga: -10 });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const errors = formatZodErrors(parsed.error);
      expect(errors.harga?.[0]).toBe('Harga tidak boleh bernilai negatif.');
      expect(errors.email?.[0]).toBe('Format email tidak valid.');
    }
  });

  it('middleware auth, role, dan verified-seller menegakkan RBAC dengan benar', async () => {
    const testApp = new Hono<AppEnv>();
    const sessions = new Map<string, ResolvedTokenSession>();

    const pembeliTok = generateAccessToken();
    sessions.set(pembeliTok.tokenHash, makeSession({ peran: 'pembeli' }));

    const pendingSellerTok = generateAccessToken();
    sessions.set(
      pendingSellerTok.tokenHash,
      makeSession({
        peran: 'penjual',
        profil_penjual: {
          id_penjual: 2,
          nama_usaha: 'UMKM Maggot Basirih',
          jenis_usaha: 'umkm',
          kecamatan: 'Banjarmasin Selatan',
          alamat: 'Jl. Basirih',
          latitude: -3.35,
          longitude: 114.58,
          status_verifikasi: 'menunggu',
        },
      })
    );

    const verifiedSellerTok = generateAccessToken();
    sessions.set(
      verifiedSellerTok.tokenHash,
      makeSession({
        peran: 'penjual',
        profil_penjual: {
          id_penjual: 1,
          nama_usaha: 'Bank Sampah IKM Bahagia',
          jenis_usaha: 'bank_sampah',
          kecamatan: 'Banjarmasin Barat',
          alamat: 'Jl. Teluk Tiram',
          latitude: -3.32,
          longitude: 114.57,
          status_verifikasi: 'terverifikasi',
        },
      })
    );

    const suspendedTok = generateAccessToken();
    sessions.set(suspendedTok.tokenHash, makeSession({ status_akun: 'ditangguhkan' }));

    const authMw = createAuthMiddleware(async (hash) => sessions.get(hash) ?? null);

    testApp.onError((err, c) => {
      if (err instanceof AppError) {
        return errorResponse(c, err.message, err.status as 401 | 403 | 409 | 422);
      }
      return errorResponse(c, 'Internal error', 500);
    });

    testApp.get('/admin-only', authMw, requireRole('admin'), (c) => okResponse(c, { ok: true }));
    testApp.get('/seller-only', authMw, requireVerifiedSeller, (c) => okResponse(c, { ok: true }));
    testApp.get('/conflict', () => {
      throw new ConflictError('Ulasan untuk barang ini sudah dikirim.');
    });

    expect((await testApp.request('/admin-only')).status).toBe(401);
    expect(
      (
        await testApp.request('/admin-only', {
          headers: { Authorization: `Bearer ${suspendedTok.plainToken}` },
        })
      ).status
    ).toBe(403);
    expect(
      (
        await testApp.request('/admin-only', {
          headers: { Authorization: `Bearer ${pembeliTok.plainToken}` },
        })
      ).status
    ).toBe(403);
    expect(
      (
        await testApp.request('/seller-only', {
          headers: { Authorization: `Bearer ${pendingSellerTok.plainToken}` },
        })
      ).status
    ).toBe(403);
    expect(
      (
        await testApp.request('/seller-only', {
          headers: { Authorization: `Bearer ${verifiedSellerTok.plainToken}` },
        })
      ).status
    ).toBe(200);
    expect((await testApp.request('/conflict')).status).toBe(409);
  });

  it('storage publik memblokir path traversal ke file di luar products/', async () => {
    const app = createApp();
    const res = await app.request('/storage/products/..%2F..%2F.env.example');
    expect(res.status).toBe(400);
  });
});
