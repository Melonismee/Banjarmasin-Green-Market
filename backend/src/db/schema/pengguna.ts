import {
  bigint,
  char,
  numeric,
  pgTable,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';

export const pengguna = pgTable('pengguna', {
  id_pengguna: bigint('id_pengguna', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
  nama: varchar('nama', { length: 100 }).notNull(),
  email: varchar('email', { length: 150 }).notNull().unique(),
  no_telepon: varchar('no_telepon', { length: 20 }),
  kecamatan: varchar('kecamatan', { length: 50 }),
  kata_sandi_hash: varchar('kata_sandi_hash', { length: 255 }).notNull(),
  peran: varchar('peran', { length: 10 }).notNull(),
  status_akun: varchar('status_akun', { length: 12 }).notNull().default('aktif'),
  dibuat_pada: timestamp('dibuat_pada', { withTimezone: true }).notNull().defaultNow(),
});

export const profilPenjual = pgTable('profil_penjual', {
  id_penjual: bigint('id_penjual', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
  id_pengguna: bigint('id_pengguna', { mode: 'number' })
    .notNull()
    .unique()
    .references(() => pengguna.id_pengguna, { onDelete: 'restrict' }),
  nama_usaha: varchar('nama_usaha', { length: 150 }).notNull(),
  jenis_usaha: varchar('jenis_usaha', { length: 50 }).notNull(),
  deskripsi_usaha: text('deskripsi_usaha'),
  alamat: text('alamat').notNull(),
  kecamatan: varchar('kecamatan', { length: 50 }).notNull(),
  latitude: numeric('latitude', { precision: 10, scale: 7 }),
  longitude: numeric('longitude', { precision: 10, scale: 7 }),
  status_verifikasi: varchar('status_verifikasi', { length: 15 }).notNull().default('menunggu'),
});

export const verifikasiPenjual = pgTable('verifikasi_penjual', {
  id_verifikasi: bigint('id_verifikasi', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
  id_penjual: bigint('id_penjual', { mode: 'number' })
    .notNull()
    .references(() => profilPenjual.id_penjual, { onDelete: 'restrict' }),
  id_admin: bigint('id_admin', { mode: 'number' }).references(() => pengguna.id_pengguna, {
    onDelete: 'set null',
  }),
  dokumen_identitas: varchar('dokumen_identitas', { length: 255 }).notNull(),
  status: varchar('status', { length: 12 }).notNull().default('menunggu'),
  catatan: text('catatan'),
  diajukan_pada: timestamp('diajukan_pada', { withTimezone: true }).notNull().defaultNow(),
  diputuskan_pada: timestamp('diputuskan_pada', { withTimezone: true }),
});

/**
 * Tabel sistem untuk menyimpan opaque bearer token (SHA-256 hex).
 * Menggantikan fungsi Laravel Sanctum sehingga mendukung logout/revoke dan expiry.
 */
export const personalAccessTokens = pgTable('personal_access_tokens', {
  id_token: bigint('id_token', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
  id_pengguna: bigint('id_pengguna', { mode: 'number' })
    .notNull()
    .references(() => pengguna.id_pengguna, { onDelete: 'cascade' }),
  nama_token: varchar('nama_token', { length: 100 }).notNull().default('web'),
  token_hash: char('token_hash', { length: 64 }).notNull().unique(),
  terakhir_dipakai: timestamp('terakhir_dipakai', { withTimezone: true }),
  kedaluwarsa_pada: timestamp('kedaluwarsa_pada', { withTimezone: true }),
  dibuat_pada: timestamp('dibuat_pada', { withTimezone: true }).notNull().defaultNow(),
});
