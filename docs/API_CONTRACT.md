# Kontrak REST API (OpenAPI-Ready) — Banjarmasin Green Market

Dokumen ini menjadi **kesepakatan kontrak API bersama** antara **Frontend Developer (`Muhammad Ibnu Sina`)** dan **Backend Developer (`Achmad Reihan Alfaiz`)**. Frontend membangun `services/*.service.js`, skema Zod, dan data mock persis mengikuti struktur JSON di bawah ini, sehingga saat Backend Bun + Hono siap, integrasi dapat langsung berjalan tanpa merombak komponen UI.

---

## 1. Konvensi Umum API

- **Base URL**: `{APP_URL}/api/v1` (contoh lokal: `http://localhost:8000/api/v1`)
- **Format Data**: JSON (`Content-Type: application/json`, `Accept: application/json`), kecuali endpoint unggah berkas menggunakan `multipart/form-data`.
- **Konvensi Penamaan Field JSON**: `snake_case` (selaras 1:1 dengan kolom PostgreSQL pada `DATABASE.md` sehingga meminimalkan transformasi di response formatter backend).
- **Autentikasi**: Header `Authorization: Bearer <token>` (opaque bearer token yang diverifikasi melalui hash SHA-256 pada tabel `personal_access_tokens`).
- **Format Tanggal/Waktu**: ISO-8601 dengan zona waktu (`TIMESTAMPTZ`, mis. `2026-11-01T08:30:00+08:00` atau UTC `Z`). Frontend memformat tampilan ke WITA (`Asia/Makassar`).
- **Format Harga & Stok**: Numerik/number di JSON (mis. `25000`, `12.5`), diformat ke `Rp 25.000` di Frontend.

### 1.1 Envelope Respons Standar

**Respons Sukses (Single Object)**
```json
{
  "success": true,
  "message": "Produk berhasil diambil.",
  "data": { "...": "..." }
}
```

**Respons Sukses (List dengan Paginasi)**
```json
{
  "success": true,
  "message": "Daftar produk berhasil diambil.",
  "data": [ { "...": "..." } ],
  "meta": {
    "current_page": 1,
    "per_page": 12,
    "total": 45,
    "last_page": 4
  }
}
```

**Respons Error Validasi (`422 Unprocessable Entity`)**
```json
{
  "success": false,
  "message": "Data yang dikirim belum lengkap atau tidak valid.",
  "errors": {
    "harga": ["Harga tidak boleh bernilai negatif."],
    "fotos": ["Unggah minimal 1 foto asli produk."]
  }
}
```

**Kode Status HTTP Standar**
- `200 OK` — Permintaan baca/ubah berhasil
- `201 Created` — Data baru berhasil dibuat
- `401 Unauthorized` — Belum login atau token tidak valid/kedaluwarsa
- `403 Forbidden` — Peran tidak sesuai RBAC, akun ditangguhkan, atau penjual belum terverifikasi
- `404 Not Found` — Data tidak ditemukan
- `409 Conflict` — Pelanggaran aturan bisnis / transisi state tidak sah (mis. stok tidak cukup, ulasan ganda, status pesanan tidak bisa diubah)
- `422 Unprocessable Entity` — Validasi input gagal

---

## 2. Daftar Endpoint per Modul (11 Modul Backend)

### Modul 1 — Autentikasi & Profil (FR-01)

| Method | Endpoint | Akses | Keterangan |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | Guest | Registrasi akun (`nama`, `email`, `kata_sandi`, `no_telepon` opsional; default `peran = 'pembeli'`) |
| `POST` | `/auth/login` | Guest | Login dengan `email` & `kata_sandi`, mengembalikan opaque `token` + profil `user` |
| `POST` | `/auth/logout` | Auth | Menghapus/mencabut token aktif di tabel `personal_access_tokens` |
| `GET` | `/auth/me` | Auth | Mengambil profil pengguna aktif + `profil_penjual` (jika ada) |
| `PUT` | `/profile` | Auth | Memperbarui `nama`, `no_telepon`, `kecamatan` opsional (dan ganti kata sandi opsional) |

**Contoh Respons `POST /auth/login` (`200`)**
```json
{
  "success": true,
  "message": "Login berhasil.",
  "data": {
    "token": "bgm_opaque_plain_text_token_example",
    "user": {
      "id_pengguna": 2,
      "nama": "Siti Aminah",
      "email": "bahagia@demo.bgm.id",
      "no_telepon": "081234567890",
      "kecamatan": "Banjarmasin Barat",
      "peran": "penjual",
      "status_akun": "aktif",
      "profil_penjual": {
        "id_penjual": 1,
        "nama_usaha": "Bank Sampah IKM Bahagia Teluk Tiram",
        "jenis_usaha": "bank_sampah",
        "kecamatan": "Banjarmasin Barat",
        "alamat": "Jl. Teluk Tiram Darat No. 12",
        "latitude": -3.3267,
        "longitude": 114.5784,
        "status_verifikasi": "terverifikasi"
      }
    }
  }
}
```

---

### Modul 2 — Verifikasi Penjual (FR-02)

| Method | Endpoint | Akses | Keterangan |
| --- | --- | --- | --- |
| `GET` | `/seller/verification` | Auth (Pembeli/Penjual) | Melihat status `profil_penjual` dan riwayat pengajuan `verifikasi_penjual` terbaru (beserta catatan penolakan) |
| `POST` | `/seller/verification` | Auth (Pembeli/Penjual) | `multipart/form-data`: `nama_usaha`, `jenis_usaha`, `deskripsi_usaha` (opsional), `kecamatan`, `alamat`, `latitude`, `longitude`, `dokumen_identitas` (file JPG/PNG/PDF maks 5 MB). Mengubah `peran` → `penjual` (jika sebelumnya pembeli) dan membuat pengajuan `menunggu`. |

---

### Modul 3 — Pengelolaan Produk Penjual (FR-03)

| Method | Endpoint | Akses | Keterangan |
| --- | --- | --- | --- |
| `GET` | `/seller/products` | Penjual Terverifikasi | Daftar produk milik penjual sendiri. Query: `q`, `status_tayang`, `page`, `per_page` |
| `POST` | `/seller/products` | Penjual Terverifikasi | `multipart/form-data`: `nama_produk`, `id_kategori`, `deskripsi`, `harga`, `satuan`, `stok`, `kondisi`, `mutu_produk`, `nomor_pendaftaran` (opsional), `kecamatan`, `alamat_pengambilan`, `fotos[]` (min. 1 file, maks. 5 file), `foto_utama_index` (default `0`). Status awal: `menunggu_verifikasi`. |
| `GET` | `/seller/products/{id}` | Penjual Terverifikasi (pemilik) | Detail produk milik sendiri beserta `catatan_verifikasi` |
| `PUT` / `POST` | `/seller/products/{id}` | Penjual Terverifikasi (pemilik) | Edit data/stok/foto produk (*mendukung `PUT` langsung atau `POST` + `_method=PUT` untuk multipart kompatibel*). Jika produk sebelumnya `perlu_perbaikan` atau `ditolak`, status kembali ke `menunggu_verifikasi`. |
| `PATCH` | `/seller/products/{id}/deactivate` | Penjual Terverifikasi (pemilik) | Mengubah `status_tayang` menjadi `nonaktif` (soft deactivation; riwayat pesanan tetap aman). |

---

### Modul 4 — Katalog Publik (FR-04)

| Method | Endpoint | Akses | Keterangan |
| --- | --- | --- | --- |
| `GET` | `/categories` | Publik | Daftar seluruh `kategori_produk` |
| `GET` | `/products` | Publik | Katalog produk dengan `status_tayang = 'tayang'`. Query: `q`, `id_kategori`, `kecamatan`, `min_harga`, `max_harga`, `id_penjual`, `sort` (`relevan`, `terbaru`, `harga_asc`, `harga_desc`), `page`, `per_page`. |
| `GET` | `/products/{id}` | Publik | Detail lengkap produk tayang + galeri `foto_produk` + `profil_penjual` (termasuk `latitude`, `longitude`, `status_verifikasi`) + ringkasan rating (`rating_rata_rata`, `jumlah_ulasan`). |

**Contoh Item `GET /products` (`200`)**
```json
{
  "id_produk": 10,
  "nama_produk": "Pupuk Kompos Organik Matang 10 kg",
  "harga": 25000,
  "satuan": "karung",
  "stok": 40,
  "kecamatan": "Banjarmasin Barat",
  "kategori": { "id_kategori": 1, "nama_kategori": "Kompos" },
  "foto_utama": "http://localhost:8000/storage/products/kompos-10kg.webp",
  "rating_rata_rata": 4.8,
  "jumlah_ulasan": 12,
  "penjual": {
    "id_penjual": 1,
    "nama_usaha": "Bank Sampah IKM Bahagia Teluk Tiram",
    "status_verifikasi": "terverifikasi"
  }
}
```

---

### Modul 5 — Komunikasi / Chat Negosiasi (FR-05)

| Method | Endpoint | Akses | Keterangan |
| --- | --- | --- | --- |
| `GET` | `/conversations` | Pembeli / Penjual | Daftar percakapan pengguna aktif, diurutkan dari pesan terbaru. Menyertakan `pesan_terakhir`, `jumlah_belum_dibaca`, lawan bicara, dan ringkasan `produk` (jika ada). Query: `q` |
| `POST` | `/conversations` | Pembeli | Memulai/mengambil percakapan dengan penjual (`id_penjual`, `id_produk` opsional). Jika percakapan untuk pasangan tersebut sudah ada, kembalikan percakapan yang ada (idempotent). |
| `GET` | `/conversations/{id}/messages` | Peserta Percakapan | Daftar pesan pada percakapan. Query opsional: `after_id` (untuk *polling* pesan baru yang hemat bandwidth) atau `page`. |
| `POST` | `/conversations/{id}/messages` | Peserta Percakapan | Kirim pesan baru (`isi_pesan`). Memicu notifikasi `pesan_baru` ke penerima. |
| `PATCH` | `/conversations/{id}/read` | Peserta Percakapan | Menandai seluruh pesan dari lawan bicara sebagai sudah dibaca (`dibaca_pada = NOW()`). |

---

### Modul 6 — Pemesanan & Transaksi (FR-06)

| Method | Endpoint | Akses | Keterangan |
| --- | --- | --- | --- |
| `GET` | `/orders` | Pembeli | Daftar pesanan pembeli. Query: `status` (`diajukan`, `disepakati`, `diambil_dikirim`, `selesai`, `dibatalkan`), `q` (cari kode/nama produk), `page` |
| `POST` | `/orders` | Pembeli | Mengajukan pesanan baru untuk **1 penjual** (lihat payload di bawah). |
| `GET` | `/orders/{id}` | Pembeli pemilik / Penjual terkait / Admin | Detail lengkap pesanan: `items[]`, info `penjual` (koordinat peta), `pembayaran[]`, status ulasan per item (`sudah_diulas`), titik temu & jadwal. |
| `PATCH` | `/orders/{id}/confirm-received` | Pembeli pemilik | Hanya saat status `diambil_dikirim` → mengubah status menjadi `selesai`. |
| `PATCH` | `/orders/{id}/cancel` | Pembeli pemilik / Penjual terkait | Membatalkan pesanan (`status_pesanan = 'dibatalkan'`) jika masih `diajukan` (atau belum dibayar lunas) dan mengembalikan stok produk. |
| `GET` | `/seller/orders` | Penjual Terverifikasi | Daftar pesanan masuk milik penjual. Query: `status`, `q`, `page` |
| `PATCH` | `/seller/orders/{id}/agree` | Penjual terkait | Mengubah status `diajukan` → `disepakati`. Wajib menyertakan `metode_serah`, `titik_temu`, `jadwal_pengambilan`, dan `catatan` (opsional). |
| `PATCH` | `/seller/orders/{id}/dispatch` | Penjual terkait | Mengubah status `disepakati` → `diambil_dikirim` (*Tandai Diambil / Dikirim*). |

**Contoh Payload `POST /orders`**
```json
{
  "id_penjual": 1,
  "catatan": "Rencana ambil hari Sabtu pagi sekitar jam 09.00 WITA.",
  "items": [
    { "id_produk": 10, "jumlah": 3 },
    { "id_produk": 12, "jumlah": 2 }
  ]
}
```

**Contoh Payload `PATCH /seller/orders/{id}/agree`**
```json
{
  "metode_serah": "ambil_sendiri",
  "titik_temu": "Bank Sampah IKM Bahagia, Jl. Teluk Tiram Darat No. 12, Banjarmasin Barat",
  "jadwal_pengambilan": "2026-11-07T09:00:00+08:00",
  "catatan": "Barang sudah disiapkan, silakan hubungi saat tiba."
}
```

---

### Modul 7 — Pembayaran Sandbox & Webhook (FR-07)

| Method | Endpoint | Akses | Keterangan |
| --- | --- | --- | --- |
| `GET` | `/payments/config` | Publik | Mengembalikan mode gateway (`midtrans_sandbox` / `midtrans_production` / `local_sandbox`), status `midtrans_configured`, dan `midtrans_client_key` publik (tanpa `server_key`). |
| `POST` | `/orders/{id}/payments` | Pembeli pemilik | Inisiasi pembayaran baru untuk pesanan `disepakati` (`metode_pembayaran`). Jika `PAYMENT_GATEWAY_SERVER_KEY` terisi, backend memanggil **Midtrans Snap Sandbox** (`/snap/v1/transactions`) dan mengembalikan `snap_token` + `payment_url` asli; bila kosong, berjalan pada mode sandbox lokal. Percobaan baru diizinkan bila transaksi sebelumnya `gagal` / `kedaluwarsa`. |
| `POST` | `/orders/{id}/payments/sync` | Pembeli pemilik / Penjual terkait / Admin | Cek & verifikasi status langsung ke **Midtrans Core Status API** (`GET /v2/{order_id}/status`), memperbarui tabel `pembayaran`, mengirim notifikasi bila `berhasil`, serta mengembalikan objek bukti `verification` (`transaction_id`, `transaction_status`, `payment_type`, `va_numbers`, `settlement_time`). |
| `GET` | `/orders/{id}/payments` | Pembeli pemilik / Penjual terkait / Admin | Riwayat seluruh percobaan pembayaran pada pesanan beserta bukti verifikasi bila tersedia. |
| `POST` | `/webhooks/payment` | Payment Gateway (Publik + Verifikasi Signature) | Mendukung notifikasi resmi **Midtrans** (`order_id`, `status_code`, `gross_amount`, `signature_key` SHA-512) maupun payload internal (`id_transaksi_gateway`, `status_pembayaran`, header `x-signature-key`). |

---

### Modul 8 — Rating & Ulasan (FR-08)

| Method | Endpoint | Akses | Keterangan |
| --- | --- | --- | --- |
| `GET` | `/products/{id}/reviews` | Publik | Daftar ulasan untuk suatu produk (paginasi). |
| `POST` | `/order-items/{id_item}/review` | Pembeli pemilik | Kirim ulasan (`rating`: 1..5, `komentar` opsional). Validasi: pesanan harus `selesai` dan item belum pernah diulas (`409` jika sudah). |

---

### Modul 9 — Dashboard Penjual (FR-09)

| Method | Endpoint | Akses | Keterangan |
| --- | --- | --- | --- |
| `GET` | `/seller/dashboard` | Penjual Terverifikasi | Mengembalikan ringkasan untuk Wireframe 2.29: `pesanan_perlu_direspons[]`, `persediaan_produk[]`, dan `rekap_penjualan` (`periode`, `total_penjualan_selesai`, `jumlah_pesanan_selesai`, `jumlah_produk_tayang`). Query opsional: `bulan`, `tahun`. |

---

### Modul 10 — Moderasi, Pelaporan & Dashboard Admin (FR-10, FR-12)

| Method | Endpoint | Akses | Keterangan |
| --- | --- | --- | --- |
| `POST` | `/reports` | Pembeli | `multipart/form-data`: `id_produk`, `id_pesanan` (opsional), `jenis_masalah`, `deskripsi`, `foto_bukti` (opsional, maks 5 MB). |
| `GET` | `/reports` | Pembeli | Daftar laporan yang dibuat pembeli sendiri beserta `status_laporan` & `catatan_admin`. |
| `GET` | `/admin/dashboard` | Admin | Mengembalikan ringkasan Wireframe 2.33: jumlah antrean & item terlama untuk `verifikasi_penjual`, `pemeriksaan_produk`, `laporan_pembeli`, serta statistik platform (`mitra_terverifikasi`, `produk_tayang`, `transaksi_selesai`) per periode (`bulan`, `tahun`). |
| `GET` | `/admin/verifications` | Admin | Antrean pengajuan verifikasi penjual (urut terlama dulu). Query: `status`, `q`, `page` |
| `PATCH` | `/admin/verifications/{id}` | Admin | Keputusan verifikasi: `{ "keputusan": "disetujui" | "ditolak", "catatan": "..." }`. `catatan` wajib jika `ditolak`. |
| `GET` | `/admin/products` | Admin | Antrean produk yang menunggu pemeriksaan (`menunggu_verifikasi`). Query: `status`, `q`, `page` |
| `PATCH` | `/admin/products/{id}/moderate` | Admin | Keputusan kurasi: `{ "keputusan": "tayang" | "perlu_perbaikan" | "ditolak", "catatan_verifikasi": "..." }`. Catatan wajib jika bukan `tayang`. |
| `GET` | `/admin/reports` | Admin | Antrean laporan ketidaksesuaian pembeli. Query: `status`, `q`, `page` |
| `PATCH` | `/admin/reports/{id}` | Admin | Tindak lanjut laporan: `{ "status_laporan": "diproses" | "selesai" | "ditolak", "catatan_admin": "..." }`. |

---

### Modul 11 — Notifikasi (FR-11)

| Method | Endpoint | Akses | Keterangan |
| --- | --- | --- | --- |
| `GET` | `/notifications` | Auth | Daftar notifikasi pengguna. Query: `filter` (`semua` | `belum_dibaca`), `page`, `per_page` |
| `GET` | `/notifications/unread-count` | Auth | Mengembalikan `{ "unread_count": 3 }` (ringan untuk badge navbar) |
| `PATCH` | `/notifications/{id}/read` | Auth (pemilik) | Menandai 1 notifikasi sudah dibaca (`dibaca_pada = NOW()`) |
| `PATCH` | `/notifications/read-all` | Auth | Menandai seluruh notifikasi pengguna sudah dibaca |

---

## 3. Pemicu Notifikasi Otomatis (Checklist Backend)

Agar tidak ada alur yang terlewat di `NotificationService`:

| Peristiwa | Penerima | `jenis_notifikasi` | `id_referensi` | Email Brevo? |
| --- | --- | --- | --- | --- |
| Pesanan baru diajukan pembeli | Penjual | `status_pesanan` | `id_pesanan` | Ya |
| Status pesanan berubah (`disepakati`, `diambil_dikirim`, `selesai`, `dibatalkan`) | Lawan transaksi | `status_pesanan` | `id_pesanan` | Ya |
| Pembayaran terkonfirmasi via webhook | Pembeli & Penjual | `status_pesanan` | `id_pesanan` | Ya |
| Pesan chat baru masuk | Lawan percakapan | `pesan_baru` | `id_percakapan` | Opsional |
| Hasil verifikasi penjual (`disetujui`/`ditolak`) | Penjual | `hasil_verifikasi` | `id_verifikasi` | Ya |
| Hasil kurasi produk (`tayang`/`perlu_perbaikan`/`ditolak`) | Penjual | `hasil_produk` | `id_produk` | Ya |
| Status laporan pembeli diperbarui admin | Pelapor | `laporan_diperbarui` | `id_laporan` | Opsional |
