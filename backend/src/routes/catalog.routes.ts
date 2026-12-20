import { Hono } from 'hono';
import { okResponse, paginatedResponse } from '../lib/api-response';
import { NotFoundError } from '../lib/app-error';
import { parseWithIndonesianErrors } from '../lib/validation';
import {
  catalogService as defaultCatalogService,
  type CatalogService,
} from '../services/catalog.service';
import type { AppEnv } from '../types/hono';
import { catalogProductsQuerySchema } from '../validators/product.schema';

export interface CatalogRoutesDeps {
  service?: CatalogService;
}

export function createCatalogRoutes(deps: CatalogRoutesDeps = {}) {
  const service = deps.service ?? defaultCatalogService;
  const router = new Hono<AppEnv>();

  // GET /api/v1/categories (Publik)
  router.get('/categories', async (c) => {
    const categories = await service.getCategories();
    return okResponse(c, categories, 'Daftar kategori berhasil diambil.');
  });

  // GET /api/v1/products (Publik — hanya status_tayang = 'tayang')
  router.get('/products', async (c) => {
    const query = parseWithIndonesianErrors(catalogProductsQuerySchema, {
      q: c.req.query('q') || undefined,
      id_kategori: c.req.query('id_kategori') || undefined,
      kecamatan: c.req.query('kecamatan') || undefined,
      min_harga: c.req.query('min_harga') || undefined,
      max_harga: c.req.query('max_harga') || undefined,
      id_penjual: c.req.query('id_penjual') || undefined,
      sort: c.req.query('sort') || undefined,
      page: c.req.query('page') || undefined,
      per_page: c.req.query('per_page') || undefined,
    });

    const { items, meta } = await service.getProducts(query);
    return paginatedResponse(c, items, meta, 'Daftar produk berhasil diambil.');
  });

  // GET /api/v1/products/:id (Publik)
  router.get('/products/:id', async (c) => {
    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundError('Produk tidak ditemukan atau sudah tidak tayang.');
    }

    const product = await service.getProductById(id);
    return okResponse(c, product, 'Detail produk berhasil diambil.');
  });

  return router;
}
