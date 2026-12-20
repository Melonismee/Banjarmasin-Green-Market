import {
  bigint,
  boolean,
  numeric,
  pgTable,
  smallint,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';
import { profilPenjual } from './pengguna';

export const kategoriProduk = pgTable('kategori_produk', {
  id_kategori: smallint('id_kategori').generatedAlwaysAsIdentity().primaryKey(),
  nama_kategori: varchar('nama_kategori', { length: 50 }).notNull().unique(),
  deskripsi: text('deskripsi'),
});

export const produk = pgTable('produk', {
  id_produk: bigint('id_produk', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
  id_penjual: bigint('id_penjual', { mode: 'number' })
    .notNull()
    .references(() => profilPenjual.id_penjual, { onDelete: 'restrict' }),
  id_kategori: smallint('id_kategori')
    .notNull()
    .references(() => kategoriProduk.id_kategori, { onDelete: 'restrict' }),
  nama_produk: varchar('nama_produk', { length: 150 }).notNull(),
  deskripsi: text('deskripsi'),
  harga: numeric('harga', { precision: 12, scale: 2 }).notNull(),
  satuan: varchar('satuan', { length: 20 }).notNull(),
  stok: numeric('stok', { precision: 10, scale: 2 }).notNull(),
  kondisi: varchar('kondisi', { length: 50 }).notNull(),
  mutu_produk: text('mutu_produk').notNull(),
  nomor_pendaftaran: varchar('nomor_pendaftaran', { length: 100 }),
  kecamatan: varchar('kecamatan', { length: 50 }).notNull(),
  alamat_pengambilan: text('alamat_pengambilan').notNull(),
  status_tayang: varchar('status_tayang', { length: 20 }).notNull().default('menunggu_verifikasi'),
  catatan_verifikasi: text('catatan_verifikasi'),
  dibuat_pada: timestamp('dibuat_pada', { withTimezone: true }).notNull().defaultNow(),
});

export const fotoProduk = pgTable('foto_produk', {
  id_foto: bigint('id_foto', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
  id_produk: bigint('id_produk', { mode: 'number' })
    .notNull()
    .references(() => produk.id_produk, { onDelete: 'cascade' }),
  url_foto: varchar('url_foto', { length: 255 }).notNull(),
  foto_utama: boolean('foto_utama').notNull().default(false),
  urutan: smallint('urutan').notNull().default(1),
});
