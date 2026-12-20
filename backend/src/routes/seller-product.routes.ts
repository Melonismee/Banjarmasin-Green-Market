import { Hono, type Context, type MiddlewareHandler } from 'hono';
import { createdResponse, okResponse, paginatedResponse } from '../lib/api-response';
import { NotFoundError, UnauthorizedError, ValidationError } from '../lib/app-error';
import { parseWithIndonesianErrors } from '../lib/validation';
import { requireAuth } from '../middleware/auth.middleware';
import { requireVerifiedSeller } from '../middleware/verified-seller.middleware';
import {
  sellerProductService as defaultService,
  type SellerProductService,
} from '../services/product.service';
import type { AppEnv } from '../types/hono';
import {
  sellerProductBodySchema,
  sellerProductsQuerySchema,
} from '../validators/product.schema';

export interface SellerProductRoutesDeps {
  service?: SellerProductService;
  authMiddleware?: MiddlewareHandler<AppEnv>;
}

function getStringField(formData: FormData, key: string): string | undefined {
  const value = formData.get(key);
  return typeof value === 'string' ? value : undefined;
}

function extractPhotoFiles(formData: FormData): File[] {
  const entries = [...formData.getAll('fotos[]'), ...formData.getAll('fotos')];
  return entries.filter((item): item is File => item instanceof File && item.size > 0);
}

async function parseMultipartProduct(formData: FormData) {
  const input = parseWithIndonesianErrors(sellerProductBodySchema, {
    nama_produk: getStringField(formData, 'nama_produk'),
    id_kategori: getStringField(formData, 'id_kategori'),
    harga: getStringField(formData, 'harga'),
    satuan: getStringField(formData, 'satuan'),
    stok: getStringField(formData, 'stok'),
    kondisi: getStringField(formData, 'kondisi'),
    mutu_produk: getStringField(formData, 'mutu_produk'),
    deskripsi: getStringField(formData, 'deskripsi'),
    nomor_pendaftaran: getStringField(formData, 'nomor_pendaftaran'),
    kecamatan: getStringField(formData, 'kecamatan'),
    alamat_pengambilan: getStringField(formData, 'alamat_pengambilan'),
    foto_utama_index: getStringField(formData, 'foto_utama_index') ?? '0',
  });

  return { input, photoFiles: extractPhotoFiles(formData) };
}

export function createSellerProductRoutes(deps: SellerProductRoutesDeps = {}) {
  const service = deps.service ?? defaultService;
  const authMw = deps.authMiddleware ?? requireAuth;

  const router = new Hono<AppEnv>();

  // Seluruh endpoint /seller/products* hanya untuk penjual terverifikasi
  router.use('/seller/products', authMw, requireVerifiedSeller);
  router.use('/seller/products/*', authMw, requireVerifiedSeller);

  // GET /api/v1/seller/products
  router.get('/seller/products', async (c) => {
    const seller = c.get('user')?.profil_penjual;
    if (!seller) throw new UnauthorizedError();

    const query = parseWithIndonesianErrors(sellerProductsQuerySchema, {
      q: c.req.query('q') || undefined,
      status_tayang: c.req.query('status_tayang') || undefined,
      page: c.req.query('page') || undefined,
      per_page: c.req.query('per_page') || undefined,
    });

    const { items, meta } = await service.list(seller.id_penjual, query);
    return paginatedResponse(c, items, meta, 'Daftar produk penjual berhasil diambil.');
  });

  // POST /api/v1/seller/products
  router.post('/seller/products', async (c) => {
    const seller = c.get('user')?.profil_penjual;
    if (!seller) throw new UnauthorizedError();

    let formData: FormData;
    try {
      formData = await c.req.formData();
    } catch {
      throw new ValidationError(
        { body: ['Gunakan format multipart/form-data saat mengunggah foto produk.'] },
        'Format data unggahan tidak valid.'
      );
    }

    const { input, photoFiles } = await parseMultipartProduct(formData);
    const created = await service.create(seller.id_penjual, input, photoFiles);
    return createdResponse(
      c,
      created,
      'Produk berhasil diajukan untuk diperiksa admin sebelum ditayangkan.'
    );
  });

  // GET /api/v1/seller/products/:id
  router.get('/seller/products/:id', async (c) => {
    const seller = c.get('user')?.profil_penjual;
    if (!seller) throw new UnauthorizedError();

    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundError('Produk tidak ditemukan.');
    }

    const product = await service.getById(seller.id_penjual, id);
    return okResponse(c, product, 'Detail produk berhasil diambil.');
  });

  // Handler bersama untuk PUT maupun POST (+ _method=PUT) multipart
  const handleUpdate = async (c: Context<AppEnv, '/seller/products/:id'>) => {
    const seller = c.get('user')?.profil_penjual;
    if (!seller) throw new UnauthorizedError();

    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundError('Produk tidak ditemukan.');
    }

    let formData: FormData;
    try {
      formData = await c.req.formData();
    } catch {
      throw new ValidationError(
        { body: ['Gunakan format multipart/form-data saat memperbarui produk.'] },
        'Format data unggahan tidak valid.'
      );
    }

    const { input, photoFiles } = await parseMultipartProduct(formData);
    const updated = await service.update(seller.id_penjual, id, input, photoFiles);
    return okResponse(c, updated, 'Perubahan produk berhasil disimpan dan diajukan.');
  };

  router.put('/seller/products/:id', handleUpdate);
  router.post('/seller/products/:id', handleUpdate);

  // PATCH /api/v1/seller/products/:id/deactivate (soft deactivation)
  router.patch('/seller/products/:id/deactivate', async (c) => {
    const seller = c.get('user')?.profil_penjual;
    if (!seller) throw new UnauthorizedError();

    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundError('Produk tidak ditemukan.');
    }

    const updated = await service.deactivate(seller.id_penjual, id);
    return okResponse(
      c,
      updated,
      'Produk berhasil dinonaktifkan dan disembunyikan dari katalog. Riwayat pesanan tetap tersimpan.'
    );
  });

  return router;
}
