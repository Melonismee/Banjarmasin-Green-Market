-- =============================================================================
-- BANJARMASIN GREEN MARKET — SKEMA BASIS DATA POSTGRESQL 16 (3NF)
-- =============================================================================
-- Acuan       : docs/DATABASE.md & Makalah Analisis & Desain (14 Entitas, 22 Relasi)
-- Penanggung  : Database Engineer (Nadya Ramadhani) & Backend (Achmad Reihan Alfaiz)
-- Catatan     : Jalankan pada database kosong `banjarmasin_green_market`.
--               Termasuk tabel sistem `personal_access_tokens` untuk autentikasi
--               opaque bearer token (SHA-256) pada backend Bun + Hono (CR-05).
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. DOMAIN AKUN & VERIFIKASI
-- -----------------------------------------------------------------------------

CREATE TABLE pengguna (
    id_pengguna     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nama            VARCHAR(100) NOT NULL,
    email           VARCHAR(150) NOT NULL UNIQUE,
    no_telepon      VARCHAR(20) NULL,
    kecamatan       VARCHAR(50) NULL,
    kata_sandi_hash VARCHAR(255) NOT NULL,
    peran           VARCHAR(10) NOT NULL
                    CHECK (peran IN ('pembeli', 'penjual', 'admin')),
    status_akun     VARCHAR(12) NOT NULL DEFAULT 'aktif'
                    CHECK (status_akun IN ('aktif', 'ditangguhkan')),
    dibuat_pada     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE pengguna IS 'Data akun seluruh pengguna (pembeli, penjual, admin) — FR-01.';

CREATE TABLE profil_penjual (
    id_penjual        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_pengguna       BIGINT NOT NULL UNIQUE
                      REFERENCES pengguna(id_pengguna) ON DELETE RESTRICT,
    nama_usaha        VARCHAR(150) NOT NULL,
    jenis_usaha       VARCHAR(50) NOT NULL
                      CHECK (jenis_usaha IN ('bank_sampah', 'ksm', 'umkm')),
    deskripsi_usaha   TEXT NULL,
    alamat            TEXT NOT NULL,
    kecamatan         VARCHAR(50) NOT NULL
                      CHECK (kecamatan IN (
                          'Banjarmasin Barat',
                          'Banjarmasin Selatan',
                          'Banjarmasin Tengah',
                          'Banjarmasin Timur',
                          'Banjarmasin Utara'
                      )),
    latitude          NUMERIC(10, 7) NULL,
    longitude         NUMERIC(10, 7) NULL,
    status_verifikasi VARCHAR(15) NOT NULL DEFAULT 'menunggu'
                      CHECK (status_verifikasi IN ('menunggu', 'terverifikasi', 'ditolak'))
);

COMMENT ON TABLE profil_penjual IS 'Profil usaha mitra penjual (1:0..1 dengan pengguna) + koordinat peta Leaflet.';

CREATE TABLE verifikasi_penjual (
    id_verifikasi     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_penjual        BIGINT NOT NULL
                      REFERENCES profil_penjual(id_penjual) ON DELETE RESTRICT,
    id_admin          BIGINT NULL
                      REFERENCES pengguna(id_pengguna) ON DELETE SET NULL,
    dokumen_identitas VARCHAR(255) NOT NULL,
    status            VARCHAR(12) NOT NULL DEFAULT 'menunggu'
                      CHECK (status IN ('menunggu', 'disetujui', 'ditolak')),
    catatan           TEXT NULL,
    diajukan_pada     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    diputuskan_pada   TIMESTAMPTZ NULL
);

COMMENT ON TABLE verifikasi_penjual IS 'Riwayat pengajuan dan keputusan verifikasi identitas penjual — FR-02.';

CREATE TABLE personal_access_tokens (
    id_token         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_pengguna      BIGINT NOT NULL
                     REFERENCES pengguna(id_pengguna) ON DELETE CASCADE,
    nama_token       VARCHAR(100) NOT NULL DEFAULT 'web',
    token_hash       CHAR(64) NOT NULL UNIQUE,
    terakhir_dipakai TIMESTAMPTZ NULL,
    kedaluwarsa_pada TIMESTAMPTZ NULL,
    dibuat_pada      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE personal_access_tokens IS 'Tabel sistem penyimpanan hash SHA-256 opaque bearer token untuk autentikasi API (pengganti Sanctum, CR-05).';

-- -----------------------------------------------------------------------------
-- 2. DOMAIN KATALOG PRODUK
-- -----------------------------------------------------------------------------

CREATE TABLE kategori_produk (
    id_kategori   SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nama_kategori VARCHAR(50) NOT NULL UNIQUE,
    deskripsi     TEXT NULL
);

COMMENT ON TABLE kategori_produk IS 'Kategori produk olahan limbah organik (Kompos, Pupuk Cair, Pakan Maggot, dll.).';

CREATE TABLE produk (
    id_produk          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_penjual         BIGINT NOT NULL
                       REFERENCES profil_penjual(id_penjual) ON DELETE RESTRICT,
    id_kategori        SMALLINT NOT NULL
                       REFERENCES kategori_produk(id_kategori) ON DELETE RESTRICT,
    nama_produk        VARCHAR(150) NOT NULL,
    deskripsi          TEXT NULL,
    harga              NUMERIC(12, 2) NOT NULL CHECK (harga >= 0),
    satuan             VARCHAR(20) NOT NULL,
    stok               NUMERIC(10, 2) NOT NULL CHECK (stok >= 0),
    kondisi            VARCHAR(50) NOT NULL,
    mutu_produk        TEXT NOT NULL,
    nomor_pendaftaran  VARCHAR(100) NULL,
    kecamatan          VARCHAR(50) NOT NULL
                       CHECK (kecamatan IN (
                           'Banjarmasin Barat',
                           'Banjarmasin Selatan',
                           'Banjarmasin Tengah',
                           'Banjarmasin Timur',
                           'Banjarmasin Utara'
                       )),
    alamat_pengambilan TEXT NOT NULL,
    status_tayang      VARCHAR(20) NOT NULL DEFAULT 'menunggu_verifikasi'
                       CHECK (status_tayang IN (
                           'draft',
                           'menunggu_verifikasi',
                           'tayang',
                           'ditolak',
                           'perlu_perbaikan',
                           'nonaktif'
                       )),
    catatan_verifikasi TEXT NULL,
    dibuat_pada        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE produk IS 'Listing produk olahan limbah organik (soft-deactivate via status_tayang = nonaktif) — FR-03, FR-04.';

CREATE TABLE foto_produk (
    id_foto    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_produk  BIGINT NOT NULL
               REFERENCES produk(id_produk) ON DELETE CASCADE,
    url_foto   VARCHAR(255) NOT NULL,
    foto_utama BOOLEAN NOT NULL DEFAULT FALSE,
    urutan     SMALLINT NOT NULL DEFAULT 1 CHECK (urutan >= 1)
);

COMMENT ON TABLE foto_produk IS 'Galeri foto asli produk (min. 1 foto divalidasi di aplikasi).';

-- Maksimal satu foto utama per produk
CREATE UNIQUE INDEX uq_foto_produk_utama
    ON foto_produk (id_produk)
    WHERE foto_utama = TRUE;

-- -----------------------------------------------------------------------------
-- 3. DOMAIN KOMUNIKASI
-- -----------------------------------------------------------------------------

CREATE TABLE percakapan (
    id_percakapan BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_pembeli    BIGINT NOT NULL
                  REFERENCES pengguna(id_pengguna) ON DELETE RESTRICT,
    id_penjual    BIGINT NOT NULL
                  REFERENCES profil_penjual(id_penjual) ON DELETE RESTRICT,
    id_produk     BIGINT NULL
                  REFERENCES produk(id_produk) ON DELETE SET NULL,
    dibuat_pada   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE percakapan IS 'Ruang obrolan pembeli dan penjual (opsional terkait produk tertentu) — FR-05.';

CREATE TABLE pesan (
    id_pesan      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_percakapan BIGINT NOT NULL
                  REFERENCES percakapan(id_percakapan) ON DELETE CASCADE,
    id_pengirim   BIGINT NOT NULL
                  REFERENCES pengguna(id_pengguna) ON DELETE RESTRICT,
    isi_pesan     TEXT NOT NULL,
    dikirim_pada  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    dibaca_pada   TIMESTAMPTZ NULL
);

COMMENT ON TABLE pesan IS 'Isi pesan dalam percakapan chat negosiasi — FR-05.';

CREATE TABLE notifikasi (
    id_notifikasi    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_pengguna      BIGINT NOT NULL
                     REFERENCES pengguna(id_pengguna) ON DELETE CASCADE,
    jenis_notifikasi VARCHAR(30) NOT NULL
                     CHECK (jenis_notifikasi IN (
                         'status_pesanan',
                         'pesan_baru',
                         'hasil_produk',
                         'hasil_verifikasi',
                         'laporan_diperbarui'
                     )),
    judul            VARCHAR(100) NOT NULL,
    isi              TEXT NOT NULL,
    id_referensi     BIGINT NULL,
    dibaca_pada      TIMESTAMPTZ NULL,
    dibuat_pada      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE notifikasi IS 'Pemberitahuan in-app perubahan status pesanan, pesan, verifikasi, dan laporan — FR-11.';

-- -----------------------------------------------------------------------------
-- 4. DOMAIN TRANSAKSI
-- -----------------------------------------------------------------------------

CREATE TABLE pesanan (
    id_pesanan         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    kode_pesanan       VARCHAR(20) NOT NULL UNIQUE,
    id_pembeli         BIGINT NOT NULL
                       REFERENCES pengguna(id_pengguna) ON DELETE RESTRICT,
    id_penjual         BIGINT NOT NULL
                       REFERENCES profil_penjual(id_penjual) ON DELETE RESTRICT,
    status_pesanan     VARCHAR(15) NOT NULL DEFAULT 'diajukan'
                       CHECK (status_pesanan IN (
                           'diajukan',
                           'disepakati',
                           'diambil_dikirim',
                           'selesai',
                           'dibatalkan'
                       )),
    metode_serah       VARCHAR(20) NULL
                       CHECK (metode_serah IN ('ambil_sendiri', 'dikirim_penjual')),
    titik_temu         TEXT NULL,
    jadwal_pengambilan TIMESTAMPTZ NULL,
    catatan            TEXT NULL,
    total_harga        NUMERIC(14, 2) NOT NULL CHECK (total_harga >= 0),
    dibuat_pada        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    diperbarui_pada    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE pesanan IS 'Header transaksi (1 pesanan = 1 penjual) + titik temu & jadwal pengambilan — FR-06.';

CREATE TABLE item_pesanan (
    id_item      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_pesanan   BIGINT NOT NULL
                 REFERENCES pesanan(id_pesanan) ON DELETE CASCADE,
    id_produk    BIGINT NOT NULL
                 REFERENCES produk(id_produk) ON DELETE RESTRICT,
    jumlah       NUMERIC(10, 2) NOT NULL CHECK (jumlah > 0),
    harga_satuan NUMERIC(12, 2) NOT NULL CHECK (harga_satuan >= 0),
    subtotal     NUMERIC(14, 2) NOT NULL CHECK (subtotal >= 0)
);

COMMENT ON TABLE item_pesanan IS 'Detail item dalam pesanan beserta price snapshot saat transaksi — FR-06.';

CREATE TABLE pembayaran (
    id_pembayaran        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_pesanan           BIGINT NOT NULL
                         REFERENCES pesanan(id_pesanan) ON DELETE RESTRICT,
    metode_pembayaran    VARCHAR(30) NULL,
    jumlah_bayar         NUMERIC(14, 2) NOT NULL CHECK (jumlah_bayar > 0),
    status_pembayaran    VARCHAR(12) NOT NULL DEFAULT 'menunggu'
                         CHECK (status_pembayaran IN ('menunggu', 'berhasil', 'gagal', 'kedaluwarsa')),
    id_transaksi_gateway VARCHAR(100) NULL UNIQUE,
    dibayar_pada         TIMESTAMPTZ NULL,
    dibuat_pada          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE pembayaran IS 'Riwayat percobaan pembayaran via payment gateway mode sandbox — FR-07.';

CREATE TABLE ulasan (
    id_ulasan   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_item     BIGINT NOT NULL UNIQUE
                REFERENCES item_pesanan(id_item) ON DELETE RESTRICT,
    rating      SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    komentar    TEXT NULL,
    dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE ulasan IS 'Rating (1-5) & ulasan pembeli (maks. 1 ulasan per item_pesanan selesai) — FR-08.';

-- -----------------------------------------------------------------------------
-- 5. DOMAIN MODERASI
-- -----------------------------------------------------------------------------

CREATE TABLE laporan_ketidaksesuaian (
    id_laporan     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_pelapor     BIGINT NOT NULL
                   REFERENCES pengguna(id_pengguna) ON DELETE RESTRICT,
    id_produk      BIGINT NOT NULL
                   REFERENCES produk(id_produk) ON DELETE RESTRICT,
    id_pesanan     BIGINT NULL
                   REFERENCES pesanan(id_pesanan) ON DELETE SET NULL,
    id_penangan    BIGINT NULL
                   REFERENCES pengguna(id_pengguna) ON DELETE SET NULL,
    jenis_masalah  VARCHAR(30) NOT NULL
                   CHECK (jenis_masalah IN (
                       'foto_tidak_sesuai',
                       'mutu_tidak_sesuai',
                       'jumlah_tidak_sesuai',
                       'info_menyesatkan',
                       'lainnya'
                   )),
    deskripsi      TEXT NOT NULL,
    foto_bukti     VARCHAR(255) NULL,
    status_laporan VARCHAR(12) NOT NULL DEFAULT 'baru'
                   CHECK (status_laporan IN ('baru', 'diproses', 'selesai', 'ditolak')),
    catatan_admin  TEXT NULL,
    dibuat_pada    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    selesai_pada   TIMESTAMPTZ NULL
);

COMMENT ON TABLE laporan_ketidaksesuaian IS 'Laporan ketidaksesuaian produk oleh pembeli & tindak lanjut moderasi admin — FR-12.';

-- -----------------------------------------------------------------------------
-- 6. INDEKS PERFORMA (NFR-02: MUAT HALAMAN <= 3 DETIK PADA 4G)
-- -----------------------------------------------------------------------------

-- Autentikasi & Token
CREATE INDEX idx_personal_access_tokens_pengguna ON personal_access_tokens (id_pengguna);

-- Katalog & Produk
CREATE INDEX idx_produk_katalog ON produk (status_tayang, id_kategori, kecamatan, harga);
CREATE INDEX idx_produk_penjual ON produk (id_penjual, status_tayang);
CREATE INDEX idx_foto_produk_utama ON foto_produk (id_produk, foto_utama, urutan);

-- Komunikasi & Unread Counter
CREATE INDEX idx_percakapan_pembeli ON percakapan (id_pembeli);
CREATE INDEX idx_percakapan_penjual ON percakapan (id_penjual);
CREATE INDEX idx_pesan_percakapan_waktu ON pesan (id_percakapan, dikirim_pada DESC);
CREATE INDEX idx_pesan_belum_dibaca ON pesan (id_percakapan, id_pengirim) WHERE dibaca_pada IS NULL;

-- Transaksi & Pembayaran
CREATE INDEX idx_pesanan_pembeli_status ON pesanan (id_pembeli, status_pesanan, dibuat_pada DESC);
CREATE INDEX idx_pesanan_penjual_status ON pesanan (id_penjual, status_pesanan, dibuat_pada DESC);
CREATE INDEX idx_item_pesanan_pesanan ON item_pesanan (id_pesanan);
CREATE INDEX idx_pembayaran_pesanan ON pembayaran (id_pesanan, dibuat_pada DESC);

-- Antrean Moderasi Admin & Notifikasi
CREATE INDEX idx_verifikasi_status_waktu ON verifikasi_penjual (status, diajukan_pada ASC);
CREATE INDEX idx_laporan_status_waktu ON laporan_ketidaksesuaian (status_laporan, dibuat_pada ASC);
CREATE INDEX idx_notifikasi_pengguna ON notifikasi (id_pengguna, dibaca_pada, dibuat_pada DESC);

COMMIT;
