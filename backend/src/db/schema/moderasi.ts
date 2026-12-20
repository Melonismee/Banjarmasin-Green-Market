import { bigint, pgTable, text, timestamp, varchar } from 'drizzle-orm/pg-core';
import { produk } from './katalog';
import { pengguna } from './pengguna';
import { pesanan } from './transaksi';

export const laporanKetidaksesuaian = pgTable('laporan_ketidaksesuaian', {
  id_laporan: bigint('id_laporan', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
  id_pelapor: bigint('id_pelapor', { mode: 'number' })
    .notNull()
    .references(() => pengguna.id_pengguna, { onDelete: 'restrict' }),
  id_produk: bigint('id_produk', { mode: 'number' })
    .notNull()
    .references(() => produk.id_produk, { onDelete: 'restrict' }),
  id_pesanan: bigint('id_pesanan', { mode: 'number' }).references(() => pesanan.id_pesanan, {
    onDelete: 'set null',
  }),
  id_penangan: bigint('id_penangan', { mode: 'number' }).references(() => pengguna.id_pengguna, {
    onDelete: 'set null',
  }),
  jenis_masalah: varchar('jenis_masalah', { length: 30 }).notNull(),
  deskripsi: text('deskripsi').notNull(),
  foto_bukti: varchar('foto_bukti', { length: 255 }),
  status_laporan: varchar('status_laporan', { length: 12 }).notNull().default('baru'),
  catatan_admin: text('catatan_admin'),
  dibuat_pada: timestamp('dibuat_pada', { withTimezone: true }).notNull().defaultNow(),
  selesai_pada: timestamp('selesai_pada', { withTimezone: true }),
});

export const notifikasi = pgTable('notifikasi', {
  id_notifikasi: bigint('id_notifikasi', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
  id_pengguna: bigint('id_pengguna', { mode: 'number' })
    .notNull()
    .references(() => pengguna.id_pengguna, { onDelete: 'cascade' }),
  jenis_notifikasi: varchar('jenis_notifikasi', { length: 30 }).notNull(),
  judul: varchar('judul', { length: 100 }).notNull(),
  isi: text('isi').notNull(),
  id_referensi: bigint('id_referensi', { mode: 'number' }),
  dibaca_pada: timestamp('dibaca_pada', { withTimezone: true }),
  dibuat_pada: timestamp('dibuat_pada', { withTimezone: true }).notNull().defaultNow(),
});
