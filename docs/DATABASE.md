# Spesifikasi Basis Data (PostgreSQL 3NF) — Banjarmasin Green Market

Dokumen ini merupakan spesifikasi teknis basis data **Banjarmasin Green Market** yang diambil dari **Bab 2.5 Makalah Analisis & Desain** (14 entitas, 22 relasi, bentuk normal ketiga / 3NF), dilengkapi dengan **rekonsiliasi perbedaan minor antara ERD, Kamus Data, dan Wireframe** serta skrip referensi DDL & indeks agar **Database Engineer (`Nadya Ramadhani`)** dan **Backend Developer (`Achmad Reihan Alfaiz`)** memiliki satu acuan kanonik.

---

## 1. Diagram Relasi Entitas (ERD — 14 Entitas & 22 Relasi)

Entitas dikelompokkan dalam 5 domain:
1. **Akun & Verifikasi**: `pengguna`, `profil_penjual`, `verifikasi_penjual`
2. **Katalog Produk**: `kategori_produk`, `produk`, `foto_produk`
3. **Komunikasi**: `percakapan`, `pesan`, `notifikasi`
4. **Transaksi**: `pesanan`, `item_pesanan`, `pembayaran`, `ulasan`
5. **Moderasi**: `laporan_ketidaksesuaian`

```mermaid
erDiagram
    pengguna ||--o| profil_penjual : "memiliki (1:0..1)"
    profil_penjual ||--o{ verifikasi_penjual : "mengajukan (1:0..N)"
    pengguna |o--o{ verifikasi_penjual : "memverifikasi (admin)"

    profil_penjual ||--o{ produk : "menjual (1:0..N)"
    kategori_produk ||--o{ produk : "mengkategorikan (1:0..N)"
    produk ||--|{ foto_produk : "memiliki (1:1..N)"

    pengguna ||--o{ percakapan : "pembeli (1:0..N)"
    profil_penjual ||--o{ percakapan : "penjual (1:0..N)"
    produk |o--o{ percakapan : "terkait opsional (0..1:0..N)"
    percakapan ||--|{ pesan : "berisi (1:1..N)"
    pengguna ||--o{ pesan : "mengirim (1:0..N)"
    pengguna ||--o{ notifikasi : "menerima (1:0..N)"

    pengguna ||--o{ pesanan : "membuat pembeli (1:0..N)"
    profil_penjual ||--o{ pesanan : "menerima penjual (1:0..N)"
    pesanan ||--|{ item_pesanan : "memuat (1:1..N)"
    produk ||--o{ item_pesanan : "dipesan (1:0..N)"
    pesanan ||--o{ pembayaran : "dibayar (1:0..N)"
    item_pesanan ||--o| ulasan : "diulas (1:0..1)"

    pengguna ||--o{ laporan_ketidaksesuaian : "melaporkan (1:0..N)"
    produk ||--o{ laporan_ketidaksesuaian : "dilaporkan (1:0..N)"
    pesanan |o--o{ laporan_ketidaksesuaian : "terkait opsional (0..1:0..N)"
    pengguna |o--o{ laporan_ketidaksesuaian : "menangani admin (0..1:0..N)"
```

---

## 2. Catatan Penting: Rekonsiliasi ERD vs Kamus Data vs Wireframe

Saat membaca `Makalah Analisis & Desain` secara rinci, ditemukan beberapa perbedaan kolom antara **Gambar 2.3 (ERD)**, **Tabel 2.5–2.18 (Kamus Data)**, **Subbab 2.6.2 (Peta Leaflet)**, **Wireframe (Gambar 2.22, 2.27, 2.28, 2.31)**, dan **Proposal UTS (Risiko R07)**. Tabel berikut menyelaraskan semuanya agar Backend & DB tidak terkendala di tengah jalan:

| Tabel | Perbedaan di Dokumen Asli | Keputusan Kanonik (Direkomendasikan) | Alasan |
| --- | --- | --- | --- |
| `pengguna` | Frame Figma `Profil Saya` (`14:2`) menampilkan pilihan *Kecamatan*; Tabel 2.5 hanya memuat `no_telepon`. | Tambahkan kolom opsional **`kecamatan VARCHAR(50) NULL`** pada `pengguna` (tetap mempertahankan `no_telepon`). | Menyelaraskan form `Profil Saya` di Figma dengan database tanpa melanggar 3NF. |
| `profil_penjual` | ERD (p.19) & Arsitektur (p.32) memuat `jenis_usaha`, `kecamatan`, `latitude`, `longitude`; Tabel 2.6 hanya menulis `Deskripsi_usaha` tanpa koordinat/kecamatan. | Sertakan **`jenis_usaha`**, **`deskripsi_usaha`** *(opsional)*, **`alamat`**, **`kecamatan`**, **`latitude`**, dan **`longitude`**. | Wajib untuk Wireframe 2.28 (*Jenis mitra*, *Kecamatan*) & integrasi peta Leaflet (Subbab 2.6.2 poin 5). |
| `produk` | ERD (p.19) memakai `alamat_pengambilan`; Tabel 2.9 memakai `alamat_produk`. Selain itu Wireframe 2.22, 2.31 & Risiko R07 mewajibkan kolom opsional *Nomor pendaftaran*. | Gunakan **`alamat_pengambilan`** (atau alias JSON `alamat_produk` konsisten di API) dan tambahkan kolom opsional **`nomor_pendaftaran VARCHAR(100) NULL`**. | Menjawab mitigasi Risiko R07 (Permentan 01/2019) & langsung cocok dengan Wireframe 2.22 & 2.31. |
| `pesanan` | ERD (p.19) memuat `metode_serah` dan `catatan`; Tabel 2.13 tidak mencantumkannya. Wireframe 2.27 & UF-08 juga menampilkan *Titik temu* dan *Jadwal pengambilan*. | Pertahankan **`metode_serah`** dan **`catatan`** dari ERD, serta tambahkan kolom opsional **`titik_temu TEXT NULL`** dan **`jadwal_pengambilan TIMESTAMPTZ NULL`**. | Diperlukan agar penjual dapat mengisi titik temu & jadwal saat menyepakati pesanan (UF-08 langkah 5 & WF 2.27). |
| `produk.status_tayang` | Tabel 2.9: `perlu perbaikan` (pakai spasi di teks). | Simpan di DB dengan snake_case: **`perlu_perbaikan`**, tampilkan di UI sebagai *"Perlu perbaikan"*. | Konsisten dengan `menunggu_verifikasi` dan `diambil_dikirim`. |

> **Catatan UAS**: Jika kolom tambahan (`nomor_pendaftaran`, `titik_temu`, `jadwal_pengambilan`) dimasukkan ke migrasi, cantumkan satu baris catatan kecil di **Bab IV (Analisis Kebutuhan & Desain vs Implementasi)** laporan UAS sebagai bentuk penyelarasan rancangan dengan wireframe.

---

## 3. Kamus Data Lengkap (14 Tabel PostgreSQL)

### 3.1 Domain Akun & Verifikasi

#### 1. `pengguna`
| Kolom | Tipe PostgreSQL | Batasan | Keterangan |
| --- | --- | --- | --- |
| `id_pengguna` | `BIGINT GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` | Identitas akun |
| `nama` | `VARCHAR(100)` | `NOT NULL` | Nama lengkap pengguna |
| `email` | `VARCHAR(150)` | `UNIQUE, NOT NULL` | Email login (simpan lowercase) |
| `no_telepon` | `VARCHAR(20)` | `NULL` | Nomor telepon/WhatsApp aktif |
| `kecamatan` | `VARCHAR(50)` | `NULL` | Opsional: kecamatan domisili pembeli di Kota Banjarmasin (Figma `14:2`) |
| `kata_sandi_hash` | `VARCHAR(255)` | `NOT NULL` | Hash bcrypt/Argon2 (tidak pernah plaintext) |
| `peran` | `VARCHAR(10)` | `NOT NULL, CHECK (peran IN ('pembeli','penjual','admin'))` | Peran RBAC |
| `status_akun` | `VARCHAR(12)` | `NOT NULL, DEFAULT 'aktif', CHECK (status_akun IN ('aktif','ditangguhkan'))` | Status aktif akun |
| `dibuat_pada` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Waktu pembuatan akun |

#### 2. `profil_penjual`
| Kolom | Tipe PostgreSQL | Batasan | Keterangan |
| --- | --- | --- | --- |
| `id_penjual` | `BIGINT GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` | Identitas profil penjual |
| `id_pengguna` | `BIGINT` | `UNIQUE, NOT NULL, FK -> pengguna(id_pengguna)` | Pemilik akun (relasi 1 : 0..1) |
| `nama_usaha` | `VARCHAR(150)` | `NOT NULL` | Nama Bank Sampah / KSM / UMKM |
| `jenis_usaha` | `VARCHAR(50)` | `NOT NULL` | `bank_sampah`, `ksm`, `umkm` (dari ERD & WF 2.28) |
| `deskripsi_usaha` | `TEXT` | `NULL` | Uraian singkat usaha |
| `alamat` | `TEXT` | `NOT NULL` | Alamat lengkap lokasi mitra |
| `kecamatan` | `VARCHAR(50)` | `NOT NULL` | 1 dari 5 kecamatan Kota Banjarmasin |
| `latitude` | `NUMERIC(10,7)` | `NULL` | Koordinat lintang untuk peta Leaflet |
| `longitude` | `NUMERIC(10,7)` | `NULL` | Koordinat bujur untuk peta Leaflet |
| `status_verifikasi` | `VARCHAR(15)` | `NOT NULL, DEFAULT 'menunggu', CHECK (status_verifikasi IN ('menunggu','terverifikasi','ditolak'))` | Denormalisasi terkontrol status terbaru |

#### 3. `verifikasi_penjual`
| Kolom | Tipe PostgreSQL | Batasan | Keterangan |
| --- | --- | --- | --- |
| `id_verifikasi` | `BIGINT GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` | Identitas pengajuan verifikasi |
| `id_penjual` | `BIGINT` | `NOT NULL, FK -> profil_penjual(id_penjual)` | Penjual yang mengajukan (bisa >1 kali jika ditolak) |
| `id_admin` | `BIGINT` | `NULL, FK -> pengguna(id_pengguna)` | Admin pemutus (`NULL` saat `menunggu`) |
| `dokumen_identitas` | `VARCHAR(255)` | `NOT NULL` | Path/URL berkas dokumen identitas mitra |
| `status` | `VARCHAR(12)` | `NOT NULL, DEFAULT 'menunggu', CHECK (status IN ('menunggu','disetujui','ditolak'))` | Status pengajuan ini |
| `catatan` | `TEXT` | `NULL` | Alasan penolakan atau catatan pemeriksaan admin |
| `diajukan_pada` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Waktu pengajuan |
| `diputuskan_pada` | `TIMESTAMPTZ` | `NULL` | Waktu keputusan admin |

---

### 3.2 Domain Katalog Produk

#### 4. `kategori_produk`
| Kolom | Tipe PostgreSQL | Batasan | Keterangan |
| --- | --- | --- | --- |
| `id_kategori` | `SMALLINT GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` | Identitas kategori |
| `nama_kategori` | `VARCHAR(50)` | `UNIQUE, NOT NULL` | Contoh: `Kompos`, `Pupuk Cair`, `Pakan Maggot`, `Media Tanam Organik` |
| `deskripsi` | `TEXT` | `NULL` | Penjelasan kategori |

#### 5. `produk`
| Kolom | Tipe PostgreSQL | Batasan | Keterangan |
| --- | --- | --- | --- |
| `id_produk` | `BIGINT GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` | Identitas produk |
| `id_penjual` | `BIGINT` | `NOT NULL, FK -> profil_penjual(id_penjual)` | Pemilik produk |
| `id_kategori` | `SMALLINT` | `NOT NULL, FK -> kategori_produk(id_kategori)` | Kategori produk |
| `nama_produk` | `VARCHAR(150)` | `NOT NULL` | Nama produk |
| `deskripsi` | `TEXT` | `NULL` | Deskripsi singkat produk |
| `harga` | `NUMERIC(12,2)` | `NOT NULL, CHECK (harga >= 0)` | Harga per satuan (IDR) |
| `satuan` | `VARCHAR(20)` | `NOT NULL` | Contoh: `kg`, `karung`, `liter`, `botol`, `paket` |
| `stok` | `NUMERIC(10,2)` | `NOT NULL, CHECK (stok >= 0)` | Stok/volume tersedia |
| `kondisi` | `VARCHAR(50)` | `NOT NULL` | Contoh: `Kering siap pakai`, `Baru dipanen`, `Cair fermentasi` |
| `mutu_produk` | `TEXT` | `NOT NULL` | Info mutu, warna, bau, kematangan, hasil uji |
| `nomor_pendaftaran` | `VARCHAR(100)` | `NULL` | Opsional (Permentan 01/2019 / Risiko R07) |
| `kecamatan` | `VARCHAR(50)` | `NOT NULL` | Kecamatan lokasi produk untuk filter pencarian |
| `alamat_pengambilan` | `TEXT` | `NOT NULL` | Alamat lengkap titik pengambilan produk |
| `status_tayang` | `VARCHAR(20)` | `NOT NULL, DEFAULT 'menunggu_verifikasi', CHECK (status_tayang IN ('draft','menunggu_verifikasi','tayang','ditolak','perlu_perbaikan','nonaktif'))` | Status kurasi & penayangan |
| `catatan_verifikasi` | `TEXT` | `NULL` | Catatan perbaikan/penolakan dari admin |
| `dibuat_pada` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Waktu pembuatan listing |

#### 6. `foto_produk`
| Kolom | Tipe PostgreSQL | Batasan | Keterangan |
| --- | --- | --- | --- |
| `id_foto` | `BIGINT GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` | Identitas foto |
| `id_produk` | `BIGINT` | `NOT NULL, FK -> produk(id_produk) ON DELETE CASCADE` | Produk pemilik foto |
| `url_foto` | `VARCHAR(255)` | `NOT NULL` | Path/URL berkas foto terkompresi |
| `foto_utama` | `BOOLEAN` | `NOT NULL, DEFAULT FALSE` | Penanda foto sampul katalog |
| `urutan` | `SMALLINT` | `NOT NULL, DEFAULT 1` | Urutan tampil galeri |

---

### 3.3 Domain Komunikasi

#### 7. `percakapan`
| Kolom | Tipe PostgreSQL | Batasan | Keterangan |
| --- | --- | --- | --- |
| `id_percakapan` | `BIGINT GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` | Identitas ruang chat |
| `id_pembeli` | `BIGINT` | `NOT NULL, FK -> pengguna(id_pengguna)` | Pembeli peserta chat |
| `id_penjual` | `BIGINT` | `NOT NULL, FK -> profil_penjual(id_penjual)` | Penjual peserta chat |
| `id_produk` | `BIGINT` | `NULL, FK -> produk(id_produk)` | Opsional: produk yang dibicarakan (*product card*) |
| `dibuat_pada` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Waktu percakapan dimulai |

#### 8. `pesan`
| Kolom | Tipe PostgreSQL | Batasan | Keterangan |
| --- | --- | --- | --- |
| `id_pesan` | `BIGINT GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` | Identitas pesan |
| `id_percakapan` | `BIGINT` | `NOT NULL, FK -> percakapan(id_percakapan) ON DELETE CASCADE` | Percakapan induk |
| `id_pengirim` | `BIGINT` | `NOT NULL, FK -> pengguna(id_pengguna)` | Pengirim pesan (pembeli atau akun pemilik penjual) |
| `isi_pesan` | `TEXT` | `NOT NULL` | Isi pesan teks |
| `dikirim_pada` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Waktu kirim |
| `dibaca_pada` | `TIMESTAMPTZ` | `NULL` | Waktu dibaca penerima (`NULL` = belum dibaca) |

#### 9. `notifikasi`
| Kolom | Tipe PostgreSQL | Batasan | Keterangan |
| --- | --- | --- | --- |
| `id_notifikasi` | `BIGINT GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` | Identitas notifikasi |
| `id_pengguna` | `BIGINT` | `NOT NULL, FK -> pengguna(id_pengguna)` | Penerima notifikasi |
| `jenis_notifikasi` | `VARCHAR(30)` | `NOT NULL` | `status_pesanan`, `pesan_baru`, `hasil_produk`, `hasil_verifikasi`, `laporan_diperbarui` |
| `judul` | `VARCHAR(100)` | `NOT NULL` | Judul singkat notifikasi |
| `isi` | `TEXT` | `NOT NULL` | Ringkasan notifikasi |
| `id_referensi` | `BIGINT` | `NULL` | ID objek terkait (tanpa FK karena polimorfik) |
| `dibaca_pada` | `TIMESTAMPTZ` | `NULL` | Waktu dibaca (`NULL` = belum dibaca) |
| `dibuat_pada` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Waktu notifikasi dibuat |

---

### 3.4 Domain Transaksi

#### 10. `pesanan`
| Kolom | Tipe PostgreSQL | Batasan | Keterangan |
| --- | --- | --- | --- |
| `id_pesanan` | `BIGINT GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` | Identitas pesanan |
| `kode_pesanan` | `VARCHAR(20)` | `UNIQUE, NOT NULL` | Kode ramah pengguna, mis. `BGM-20261101-0001` |
| `id_pembeli` | `BIGINT` | `NOT NULL, FK -> pengguna(id_pengguna)` | Pembeli |
| `id_penjual` | `BIGINT` | `NOT NULL, FK -> profil_penjual(id_penjual)` | 1 pesanan = tepat 1 penjual |
| `status_pesanan` | `VARCHAR(15)` | `NOT NULL, DEFAULT 'diajukan', CHECK (status_pesanan IN ('diajukan','disepakati','diambil_dikirim','selesai','dibatalkan'))` | Status siklus transaksi |
| `metode_serah` | `VARCHAR(20)` | `NULL, CHECK (metode_serah IN ('ambil_sendiri','dikirim_penjual'))` | Metode serah terima yang disepakati |
| `titik_temu` | `TEXT` | `NULL` | Alamat/catatan titik temu pengambilan (WF 2.27) |
| `jadwal_pengambilan` | `TIMESTAMPTZ` | `NULL` | Jadwal pengambilan/pengiriman disepakati (WF 2.27) |
| `catatan` | `TEXT` | `NULL` | Catatan tambahan pembeli/penjual |
| `total_harga` | `NUMERIC(14,2)` | `NOT NULL, CHECK (total_harga >= 0)` | Total harga terkunci saat pengajuan |
| `dibuat_pada` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Waktu pengajuan dibuat |
| `diperbarui_pada` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Waktu pembaruan status terakhir |

#### 11. `item_pesanan`
| Kolom | Tipe PostgreSQL | Batasan | Keterangan |
| --- | --- | --- | --- |
| `id_item` | `BIGINT GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` | Identitas item pesanan |
| `id_pesanan` | `BIGINT` | `NOT NULL, FK -> pesanan(id_pesanan) ON DELETE CASCADE` | Pesanan induk |
| `id_produk` | `BIGINT` | `NOT NULL, FK -> produk(id_produk)` | Produk yang dipesan |
| `jumlah` | `NUMERIC(10,2)` | `NOT NULL, CHECK (jumlah > 0)` | Jumlah dipesan |
| `harga_satuan` | `NUMERIC(12,2)` | `NOT NULL, CHECK (harga_satuan >= 0)` | *Price snapshot* saat transaksi dibuat |
| `subtotal` | `NUMERIC(14,2)` | `NOT NULL, CHECK (subtotal >= 0)` | `jumlah * harga_satuan` |

#### 12. `pembayaran`
| Kolom | Tipe PostgreSQL | Batasan | Keterangan |
| --- | --- | --- | --- |
| `id_pembayaran` | `BIGINT GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` | Identitas percobaan pembayaran |
| `id_pesanan` | `BIGINT` | `NOT NULL, FK -> pesanan(id_pesanan)` | Pesanan yang dibayar (1:0..N untuk riwayat retry) |
| `metode_pembayaran` | `VARCHAR(30)` | `NULL` | Contoh: `qris`, `bank_transfer`, `ewallet`, `tunai_cod` |
| `jumlah_bayar` | `NUMERIC(14,2)` | `NOT NULL, CHECK (jumlah_bayar > 0)` | Nominal pembayaran |
| `status_pembayaran` | `VARCHAR(12)` | `NOT NULL, DEFAULT 'menunggu', CHECK (status_pembayaran IN ('menunggu','berhasil','gagal','kedaluwarsa'))` | Status transaksi pembayaran |
| `id_transaksi_gateway` | `VARCHAR(100)` | `UNIQUE, NULL` | Referensi unik dari payment gateway sandbox |
| `dibayar_pada` | `TIMESTAMPTZ` | `NULL` | Waktu terkonfirmasi lunas |
| `dibuat_pada` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Waktu inisiasi pembayaran |

#### 13. `ulasan`
| Kolom | Tipe PostgreSQL | Batasan | Keterangan |
| --- | --- | --- | --- |
| `id_ulasan` | `BIGINT GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` | Identitas ulasan |
| `id_item` | `BIGINT` | `UNIQUE, NOT NULL, FK -> item_pesanan(id_item)` | 1 item pesanan = maks. 1 ulasan |
| `rating` | `SMALLINT` | `NOT NULL, CHECK (rating BETWEEN 1 AND 5)` | Nilai bintang 1 s.d. 5 |
| `komentar` | `TEXT` | `NULL` | Komentar pembeli |
| `dibuat_pada` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Waktu ulasan dikirim |

---

### 3.5 Domain Moderasi

#### 14. `laporan_ketidaksesuaian`
| Kolom | Tipe PostgreSQL | Batasan | Keterangan |
| --- | --- | --- | --- |
| `id_laporan` | `BIGINT GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` | Identitas laporan |
| `id_pelapor` | `BIGINT` | `NOT NULL, FK -> pengguna(id_pengguna)` | Pembeli pelapor |
| `id_produk` | `BIGINT` | `NOT NULL, FK -> produk(id_produk)` | Produk yang dilaporkan |
| `id_pesanan` | `BIGINT` | `NULL, FK -> pesanan(id_pesanan)` | Opsional jika terkait transaksi |
| `id_penangan` | `BIGINT` | `NULL, FK -> pengguna(id_pengguna)` | Admin yang menangani |
| `jenis_masalah` | `VARCHAR(30)` | `NOT NULL` | `foto_tidak_sesuai`, `mutu_tidak_sesuai`, `jumlah_tidak_sesuai`, `info_menyesatkan`, `lainnya` |
| `deskripsi` | `TEXT` | `NOT NULL` | Uraian ketidaksesuaian |
| `foto_bukti` | `VARCHAR(255)` | `NULL` | Path/URL berkas foto bukti |
| `status_laporan` | `VARCHAR(12)` | `NOT NULL, DEFAULT 'baru', CHECK (status_laporan IN ('baru','diproses','selesai','ditolak'))` | Status penanganan laporan |
| `catatan_admin` | `TEXT` | `NULL` | Hasil pemeriksaan & tindak lanjut admin |
| `dibuat_pada` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Waktu laporan masuk |
| `selesai_pada` | `TIMESTAMPTZ` | `NULL` | Waktu laporan selesai/ditolak |

---

## 4. Aturan Integritas Bisnis Wajib di Level Database & Service

1. **Denormalisasi Terkontrol (`status_verifikasi`)**: Setiap kali admin memutuskan `verifikasi_penjual.status` (`disetujui`/`ditolak`), backend **WAJIB** memperbarui `profil_penjual.status_verifikasi` (`terverifikasi`/`ditolak`) di dalam **satu `db.transaction()`** (Drizzle ORM) agar tidak pernah terjadi ketidaksinkronan.
2. **Soft Deactivation Produk**: Produk yang sudah pernah masuk `item_pesanan` **TIDAK BOLEH** di-`DELETE` secara fisik (`ON DELETE RESTRICT`). Gunakan `status_tayang = 'nonaktif'` agar histori transaksi pembeli & penjual tetap utuh.
3. **Price Snapshot Transaksi**: Saat membuat `pesanan`, backend wajib mengambil harga terkini dari tabel `produk`, menguncinya di `item_pesanan.harga_satuan`, menghitung `subtotal = jumlah * harga_satuan`, dan menjumlahkannya ke `pesanan.total_harga` di sisi server (jangan percaya perhitungan harga dari client).
4. **Satu Pesanan = Satu Penjual**: Backend wajib memvalidasi bahwa semua `id_produk` di dalam `items[]` saat membuat pesanan memiliki `id_penjual` yang sama, berstatus `tayang`, dan stoknya mencukupi.
5. **Pengurangan & Pengembalian Stok**: Stok dikurangi secara atomik (`SELECT ... FOR UPDATE` / `.for('update')` di Drizzle ORM) saat pesanan dibuat atau disepakati (tetapkan **saat pesanan dibuat/diajukan** agar stok tidak *oversell*, dan kembalikan otomatis jika pesanan diubah ke `dibatalkan`).
6. **Validasi 1 Ulasan per Item Selesai**: Selain constraint `UNIQUE(id_item)`, backend wajib memeriksa bahwa `pesanan.id_pembeli === currentUser.id_pengguna` dan `pesanan.status_pesanan === 'selesai'`.
7. **Minimal 1 Foto Asli Produk**: Backend wajib memvalidasi minimal 1 baris `foto_produk` saat produk diajukan (`menunggu_verifikasi`), dan tepat 1 foto bertanda `foto_utama = true`.
8. **Tabel Tambahan Token Autentikasi (`personal_access_tokens`)**: Selain 14 tabel domain di atas, backend Bun + Hono menggunakan 1 tabel sistem `personal_access_tokens` untuk menyimpan hash SHA-256 *opaque bearer token* (mendukung *revoke* saat `POST /auth/logout` dan kedaluwarsa token, menggantikan fungsi Laravel Sanctum):
   ```sql
   CREATE TABLE personal_access_tokens (
       id_token        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
       id_pengguna     BIGINT NOT NULL REFERENCES pengguna(id_pengguna) ON DELETE CASCADE,
       nama_token      VARCHAR(100) NOT NULL DEFAULT 'web',
       token_hash      CHAR(64) NOT NULL UNIQUE, -- SHA-256 hex dari plain token
       terakhir_dipakai TIMESTAMPTZ NULL,
       kedaluwarsa_pada TIMESTAMPTZ NULL,
       dibuat_pada     TIMESTAMPTZ NOT NULL DEFAULT NOW()
   );
   ```

---

## 5. Rekomendasi Indeks PostgreSQL (Performa NFR-02)

```sql
-- Katalog & Pencarian Cepat (FR-04)
CREATE INDEX idx_produk_katalog ON produk (status_tayang, id_kategori, kecamatan, harga);
CREATE INDEX idx_produk_penjual ON produk (id_penjual, status_tayang);
CREATE INDEX idx_foto_produk_utama ON foto_produk (id_produk, foto_utama, urutan);

-- Chat & Unread Counter (FR-05)
CREATE INDEX idx_percakapan_pembeli ON percakapan (id_pembeli);
CREATE INDEX idx_percakapan_penjual ON percakapan (id_penjual);
CREATE INDEX idx_pesan_percakapan_waktu ON pesan (id_percakapan, dikirim_pada DESC);
CREATE INDEX idx_pesan_belum_dibaca ON pesan (id_percakapan, id_pengirim) WHERE dibaca_pada IS NULL;

-- Transaksi & Dashboard (FR-06, FR-09, FR-10)
CREATE INDEX idx_pesanan_pembeli_status ON pesanan (id_pembeli, status_pesanan, dibuat_pada DESC);
CREATE INDEX idx_pesanan_penjual_status ON pesanan (id_penjual, status_pesanan, dibuat_pada DESC);
CREATE INDEX idx_pembayaran_pesanan ON pembayaran (id_pesanan, dibuat_pada DESC);

-- Antrean Moderasi Admin & Notifikasi (FR-10, FR-11, FR-12)
CREATE INDEX idx_verifikasi_status_waktu ON verifikasi_penjual (status, diajukan_pada ASC);
CREATE INDEX idx_laporan_status_waktu ON laporan_ketidaksesuaian (status_laporan, dibuat_pada ASC);
CREATE INDEX idx_notifikasi_pengguna ON notifikasi (id_pengguna, dibaca_pada, dibuat_pada DESC);
```

---

## 6. Data Awal (*Seed Data*) untuk Pengembangan & Demo UAS

Sesuai ketentuan UAS MPTI (*"Gunakan data uji/dummy bila sistem melibatkan data pribadi atau data sensitif"*), seluruh akun & data demo wajib memakai data dummy realistis wilayah **Kota Banjarmasin**:

1. **5 Kecamatan Resmi Kota Banjarmasin** (konstanta & filter):
   - `Banjarmasin Barat`
   - `Banjarmasin Selatan`
   - `Banjarmasin Tengah`
   - `Banjarmasin Timur`
   - `Banjarmasin Utara`
2. **Kategori Produk Awal (`kategori_produk`)**:
   - `Kompos` — Pupuk kompos padat hasil pengomposan limbah organik.
   - `Pupuk Cair` — Pupuk organik cair (POC) & eco-enzyme pertanian.
   - `Pakan Maggot` — Maggot BSF segar/kering untuk pakan ikan & unggas.
   - `Media Tanam` — Campuran kompos & bahan organik siap tanam.
3. **Akun Dummy Demo (Password dev diset lewat Seeder lokal, jangan ditulis di laporan/PPT)**:
   - 1 Admin Pengelola (`admin@demo.bgm.id`)
   - 2 Penjual Terverifikasi (contoh: `Bank Sampah IKM Bahagia Teluk Tiram` di Banjarmasin Barat `lat: -3.3267, lng: 114.5784`; `KSM Hijau Sungai Andai` di Banjarmasin Utara `lat: -3.2856, lng: 114.6112`)
   - 1 Penjual Menunggu Verifikasi (untuk demo alur verifikasi admin)
   - 2 Pembeli Dummy (`pembeli1@demo.bgm.id`, `pembeli2@demo.bgm.id`)
4. **Produk & Transaksi Dummy**: Minimal 6 produk `tayang`, 1 produk `menunggu_verifikasi`, 1 produk `perlu_perbaikan`, dan 2 contoh pesanan (`diajukan` dan `selesai` untuk demo ulasan).
