import { z } from 'zod';
import { KECAMATAN_LIST, PRODUCT_PUBLISH_STATUSES } from '../lib/enums';

function optionalTextSchema(max: number, label: string) {
  return z
    .union([z.string(), z.null(), z.undefined()])
    .transform((val) => {
      const trimmed = typeof val === 'string' ? val.trim() : '';
      return trimmed.length > 0 ? trimmed : null;
    })
    .refine((val) => val === null || val.length <= max, {
      message: `${label} maksimal ${max} karakter.`,
    });
}

export const sellerProductBodySchema = z.object({
  nama_produk: z
    .string({ error: 'Nama produk wajib diisi.' })
    .trim()
    .min(3, 'Nama produk minimal 3 karakter.')
    .max(150, 'Nama produk maksimal 150 karakter.'),
  id_kategori: z.coerce
    .number({ error: 'Pilih kategori produk terlebih dahulu.' })
    .int('Kategori produk tidak valid.')
    .positive('Pilih kategori produk terlebih dahulu.'),
  harga: z.coerce
    .number({ error: 'Masukkan harga dalam angka.' })
    .finite('Masukkan harga dalam angka.')
    .min(0, 'Harga tidak boleh bernilai negatif.'),
  satuan: z
    .string({ error: 'Satuan produk wajib diisi.' })
    .trim()
    .min(1, 'Pilih atau isi satuan produk (misalnya kg atau karung).')
    .max(20, 'Satuan maksimal 20 karakter.'),
  stok: z.coerce
    .number({ error: 'Masukkan jumlah stok dalam angka.' })
    .finite('Masukkan jumlah stok dalam angka.')
    .min(0, 'Stok tidak boleh bernilai negatif.'),
  kondisi: z
    .string({ error: 'Jelaskan kondisi produk secara singkat.' })
    .trim()
    .min(3, 'Jelaskan kondisi produk secara singkat (minimal 3 karakter).')
    .max(50, 'Kondisi maksimal 50 karakter.'),
  mutu_produk: z
    .string({ error: 'Informasi mutu produk wajib diisi.' })
    .trim()
    .min(5, 'Jelaskan karakteristik atau informasi mutu produk (minimal 5 karakter).')
    .max(2000, 'Informasi mutu maksimal 2000 karakter.'),
  deskripsi: optionalTextSchema(2000, 'Deskripsi produk'),
  nomor_pendaftaran: optionalTextSchema(100, 'Nomor pendaftaran'),
  kecamatan: z.enum(KECAMATAN_LIST, {
    error: 'Pilih salah satu dari 5 kecamatan di Kota Banjarmasin.',
  }),
  alamat_pengambilan: z
    .string({ error: 'Alamat lengkap pengambilan produk wajib diisi.' })
    .trim()
    .min(8, 'Masukkan alamat lengkap lokasi pengambilan produk (minimal 8 karakter).')
    .max(500, 'Alamat pengambilan maksimal 500 karakter.'),
  foto_utama_index: z.coerce.number().int().min(0).default(0),
});

export type SellerProductBodyInput = z.infer<typeof sellerProductBodySchema>;

export const sellerProductsQuerySchema = z.object({
  q: z.string().trim().optional().default(''),
  status_tayang: z
    .union([z.enum(PRODUCT_PUBLISH_STATUSES), z.literal(''), z.undefined()])
    .transform((val) => (val ? val : undefined)),
  page: z.coerce.number().int().min(1).default(1),
  per_page: z.coerce.number().int().min(1).max(50).default(10),
});

export type SellerProductsQuery = z.infer<typeof sellerProductsQuerySchema>;

export const catalogProductsQuerySchema = z.object({
  q: z.string().trim().optional().default(''),
  id_kategori: z
    .union([z.coerce.number().int().positive(), z.literal(''), z.undefined()])
    .transform((val) => (typeof val === 'number' ? val : undefined)),
  kecamatan: z
    .union([z.enum(KECAMATAN_LIST), z.literal(''), z.undefined()])
    .transform((val) => (val ? val : undefined)),
  min_harga: z
    .union([z.coerce.number().min(0), z.literal(''), z.undefined()])
    .transform((val) => (typeof val === 'number' && Number.isFinite(val) ? val : undefined)),
  max_harga: z
    .union([z.coerce.number().min(0), z.literal(''), z.undefined()])
    .transform((val) => (typeof val === 'number' && Number.isFinite(val) ? val : undefined)),
  id_penjual: z
    .union([z.coerce.number().int().positive(), z.literal(''), z.undefined()])
    .transform((val) => (typeof val === 'number' ? val : undefined)),
  sort: z.enum(['relevan', 'terbaru', 'harga_asc', 'harga_desc']).default('relevan'),
  page: z.coerce.number().int().min(1).default(1),
  per_page: z.coerce.number().int().min(1).max(50).default(9),
});

export type CatalogProductsQuery = z.infer<typeof catalogProductsQuerySchema>;
