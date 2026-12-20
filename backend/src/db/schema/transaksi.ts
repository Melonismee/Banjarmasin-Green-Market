import {
  bigint,
  numeric,
  pgTable,
  smallint,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';
import { produk } from './katalog';
import { pengguna, profilPenjual } from './pengguna';

export const pesanan = pgTable('pesanan', {
  id_pesanan: bigint('id_pesanan', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
  kode_pesanan: varchar('kode_pesanan', { length: 20 }).notNull().unique(),
  id_pembeli: bigint('id_pembeli', { mode: 'number' })
    .notNull()
    .references(() => pengguna.id_pengguna, { onDelete: 'restrict' }),
  id_penjual: bigint('id_penjual', { mode: 'number' })
    .notNull()
    .references(() => profilPenjual.id_penjual, { onDelete: 'restrict' }),
  status_pesanan: varchar('status_pesanan', { length: 15 }).notNull().default('diajukan'),
  metode_serah: varchar('metode_serah', { length: 20 }),
  titik_temu: text('titik_temu'),
  jadwal_pengambilan: timestamp('jadwal_pengambilan', { withTimezone: true }),
  catatan: text('catatan'),
  total_harga: numeric('total_harga', { precision: 14, scale: 2 }).notNull(),
  dibuat_pada: timestamp('dibuat_pada', { withTimezone: true }).notNull().defaultNow(),
  diperbarui_pada: timestamp('diperbarui_pada', { withTimezone: true }).notNull().defaultNow(),
});

export const itemPesanan = pgTable('item_pesanan', {
  id_item: bigint('id_item', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
  id_pesanan: bigint('id_pesanan', { mode: 'number' })
    .notNull()
    .references(() => pesanan.id_pesanan, { onDelete: 'cascade' }),
  id_produk: bigint('id_produk', { mode: 'number' })
    .notNull()
    .references(() => produk.id_produk, { onDelete: 'restrict' }),
  jumlah: numeric('jumlah', { precision: 10, scale: 2 }).notNull(),
  harga_satuan: numeric('harga_satuan', { precision: 12, scale: 2 }).notNull(),
  subtotal: numeric('subtotal', { precision: 14, scale: 2 }).notNull(),
});

export const pembayaran = pgTable('pembayaran', {
  id_pembayaran: bigint('id_pembayaran', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
  id_pesanan: bigint('id_pesanan', { mode: 'number' })
    .notNull()
    .references(() => pesanan.id_pesanan, { onDelete: 'restrict' }),
  metode_pembayaran: varchar('metode_pembayaran', { length: 30 }),
  jumlah_bayar: numeric('jumlah_bayar', { precision: 14, scale: 2 }).notNull(),
  status_pembayaran: varchar('status_pembayaran', { length: 12 }).notNull().default('menunggu'),
  id_transaksi_gateway: varchar('id_transaksi_gateway', { length: 100 }).unique(),
  dibayar_pada: timestamp('dibayar_pada', { withTimezone: true }),
  dibuat_pada: timestamp('dibuat_pada', { withTimezone: true }).notNull().defaultNow(),
});

export const ulasan = pgTable('ulasan', {
  id_ulasan: bigint('id_ulasan', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
  id_item: bigint('id_item', { mode: 'number' })
    .notNull()
    .unique()
    .references(() => itemPesanan.id_item, { onDelete: 'restrict' }),
  rating: smallint('rating').notNull(),
  komentar: text('komentar'),
  dibuat_pada: timestamp('dibuat_pada', { withTimezone: true }).notNull().defaultNow(),
});
