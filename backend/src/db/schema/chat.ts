import { bigint, pgTable, text, timestamp } from 'drizzle-orm/pg-core';
import { produk } from './katalog';
import { pengguna, profilPenjual } from './pengguna';

export const percakapan = pgTable('percakapan', {
  id_percakapan: bigint('id_percakapan', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
  id_pembeli: bigint('id_pembeli', { mode: 'number' })
    .notNull()
    .references(() => pengguna.id_pengguna, { onDelete: 'restrict' }),
  id_penjual: bigint('id_penjual', { mode: 'number' })
    .notNull()
    .references(() => profilPenjual.id_penjual, { onDelete: 'restrict' }),
  id_produk: bigint('id_produk', { mode: 'number' }).references(() => produk.id_produk, {
    onDelete: 'set null',
  }),
  dibuat_pada: timestamp('dibuat_pada', { withTimezone: true }).notNull().defaultNow(),
});

export const pesan = pgTable('pesan', {
  id_pesan: bigint('id_pesan', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
  id_percakapan: bigint('id_percakapan', { mode: 'number' })
    .notNull()
    .references(() => percakapan.id_percakapan, { onDelete: 'cascade' }),
  id_pengirim: bigint('id_pengirim', { mode: 'number' })
    .notNull()
    .references(() => pengguna.id_pengguna, { onDelete: 'restrict' }),
  isi_pesan: text('isi_pesan').notNull(),
  dikirim_pada: timestamp('dikirim_pada', { withTimezone: true }).notNull().defaultNow(),
  dibaca_pada: timestamp('dibaca_pada', { withTimezone: true }),
});
