# Panduan Estafet Backend & Database (Setelah `git pull`)

Dokumen ini ditujukan khusus untuk **Backend Developer (`Achmad Reihan Alfaiz`)** dan **Database Engineer (`Nadya Ramadhani`)** agar dapat langsung membangun database PostgreSQL dan **Bun + Hono REST API** tanpa menebak-nebak kebutuhan Frontend.

> **Aturan Wajib Progres & GitHub Push (`https://github.com/Melonismee/Banjarmasin-Green-Market.git`)**:
> Setiap selesai mengerjakan 1 modul/checklist di bawah dan lolos uji lokal (`bun test` / Postman), **WAJIB langsung centang (`- [ ]` → `- [x]`)**, perbarui kolom **Tersambung BE?** di [FRONTEND_ROADMAP.md](./FRONTEND_ROADMAP.md) jika sudah terintegrasi, lalu **langsung `git commit` & `git push` ke GitHub**.

---

## 1. Kenapa Pekerjaan Backend Sudah Ringan di Repo Ini?

Seluruh keputusan desain & kontrak sudah disiapkan sebelumnya:
- **Skema 14 tabel PostgreSQL + indeks + rekonsiliasi kolom** sudah lengkap di [DATABASE.md](./DATABASE.md).
- **Daftar endpoint, HTTP method, payload request, dan contoh JSON response** sudah fix di [API_CONTRACT.md](./API_CONTRACT.md).
- **Aturan RBAC, 5 *state machine*, keamanan/PDP, dan format error** sudah dirinci di [RULES.md](./RULES.md).
- **Frontend (`frontend/`)** memakai *service layer* terisolasi (`src/services/*.service.js`) dengan mode `NEXT_PUBLIC_USE_MOCK_API`. Artinya: **Backend bisa langsung mengetes tiap modul yang baru selesai menggunakan tampilan Frontend asli!**

---

## 2. Langkah 1 — Setup Database (`Nadya Ramadhani`)

Artefak dasar database **sudah disiapkan** di folder `database/`:
- [x] `database/schema.sql` — DDL PostgreSQL 16 lengkap (14 tabel 3NF + tabel sistem `personal_access_tokens`, constraint, & indeks performa).
- [x] `database/seed_dummy.sql` — Data dummy realistis Kota Banjarmasin siap demo & UAT *(hash bcrypt `$2y$10$` kompatibel dengan `Bun.password`)*.
- [x] `database/backup/backup_daily.sh` — Skrip backup harian (`pg_dump` + `rsync` + `rclone`).

Langkah yang masih perlu dijalankan di mesin lokal/server:
- [x] Buat database lokal PostgreSQL bernama `banjarmasin_green_market` dan verifikasi eksekusi `schema.sql` + `seed_dummy.sql` (termasuk tabel `personal_access_tokens` — **15 tabel**, `pengguna: 6`, `produk: 8`, `pesanan: 2` terverifikasi live pada PostgreSQL 18 lokal).
- [x] Lakukan uji pemulihan (*restore test*) pada database uji sementara (`pg_dump` `47.709 bytes` dalam `749 ms`, restore `735 ms`: `15` tabel utuh; simpan bukti tangkapan layar saat penyusunan lampiran UAS, NFR-03).

Urutan ketergantungan Foreign Key (untuk pembuatan tabel/skema Drizzle agar tidak gagal FK):
1. `pengguna`
2. `profil_penjual` *(FK → `pengguna`)*
3. `verifikasi_penjual` *(FK → `profil_penjual`, `pengguna`)*
4. `kategori_produk`
5. `produk` *(FK → `profil_penjual`, `kategori_produk`)*
6. `foto_produk` *(FK → `produk`)*
7. `percakapan` *(FK → `pengguna`, `profil_penjual`, `produk`)*
8. `pesan` *(FK → `percakapan`, `pengguna`)*
9. `pesanan` *(FK → `pengguna`, `profil_penjual`)*
10. `item_pesanan` *(FK → `pesanan`, `produk`)*
11. `pembayaran` *(FK → `pesanan`)*
12. `ulasan` *(FK → `item_pesanan`)*
13. `laporan_ketidaksesuaian` *(FK → `pengguna`, `produk`, `pesanan`)*
14. `notifikasi` *(FK → `pengguna`)*
15. `personal_access_tokens` *(FK → `pengguna`; penyimpanan hash SHA-256 opaque bearer token — lihat [DATABASE.md](./DATABASE.md))*

---

## 3. Langkah 2 — Urutan Pembangunan Endpoint Backend (`Achmad Reihan Alfaiz`)

Kerjakan berdasarkan **Gelombang** agar sesuai prioritas demo UAS (Tier 1 dulu baru Tier 2):

### Fondasi Bun + Hono (Hari 1–2)
- [x] Inisialisasi proyek **Bun + TypeScript** di `backend/`, pasang `hono`, `zod`, `drizzle-orm`, `postgres`, `drizzle-kit`, `sharp`, `@types/bun`, dan `typescript` *(OpenAPI `@hono/zod-openapi` dapat ditambahkan belakangan)*.
- [x] Buat `backend/.env.example` (`DATABASE_URL`, `PORT=8000`, `APP_TIMEZONE=Asia/Makassar`, `FRONTEND_URL=http://localhost:3000`) & validasi via `src/config/env.ts` *(salin ke `backend/.env` lokal masing-masing)*.
- [x] Konfigurasi middleware `hono/cors` agar mengizinkan `http://localhost:3000` (dan URL staging via `FRONTEND_URL`), route statis aman `/storage/products/*`, serta endpoint `/api/v1/health` & `/api/v1/health/db`. *(Opsional: pasang Scalar / Swagger UI untuk OpenAPI 3.0.)*
- [x] Buat `src/lib/api-response.ts` (envelope `{ success, message, data, meta, errors }` sesuai [API_CONTRACT.md](./API_CONTRACT.md)), `src/lib/app-error.ts`, `src/lib/validation.ts` (error Zod Bahasa Indonesia), `src/lib/storage.ts`, dan global error handler (`app.onError` / `app.notFound`).
- [x] Buat konstanta/tipe status (`src/lib/enums.ts`), utilitas token (`src/lib/token.ts`), dan 4 Middleware (`auth.middleware.ts`, `active-account.middleware.ts`, `role.middleware.ts`, `verified-seller.middleware.ts`).
- [x] Definisikan skema **Drizzle ORM** di `src/db/schema/*.ts` untuk 14 tabel domain + `personal_access_tokens` (`src/db/client.ts` + `drizzle.config.ts`) & lolos `bun run typecheck` + `bun test` (10/10 pass).

### Gelombang 1 — Endpoint Tier 1 (Wajib Penuh untuk Demo UAS)
Kerjakan berurutan agar bisa langsung diintegrasikan per modul dengan Frontend:
- [x] **Modul 1 — Autentikasi (`FR-01`)**: `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `PUT /profile` *(password via `Bun.password`, opaque token SHA-256; lolos `bun test` — siap uji integrasi DB lokal)*.
- [x] **Modul 2 — Verifikasi Penjual (`FR-02`)**: `GET /seller/verification`, `POST /seller/verification` *(simpan dokumen di disk private `backend/storage/private/verifications/`!)*, & `GET /verifications/{id}/document` *(khusus pemilik & admin, lolos `bun test`)*.
- [x] **Modul 10a — Admin Verifikasi & Kurasi (`FR-02`, `FR-10`)**: `GET /admin/dashboard`, `GET /admin/verifications`, `PATCH /admin/verifications/{id}` *(sinkronkan `profil_penjual.status_verifikasi` dalam `db.transaction()` + notifikasi)*, `GET /admin/products`, & `PATCH /admin/products/{id}/moderate` *(lolos `bun test`)*.
- [x] **Modul 3 — Produk Penjual (`FR-03`)**: `GET/POST/PUT /seller/products` *(dukung `POST` + `_method=PUT`)*, `PATCH /seller/products/{id}/deactivate`, plus kompresi gambar WebP via `image-optimization.service.ts` (`sharp`) & `PATCH /admin/products/{id}/moderate` *(lolos `bun test`)*.
- [x] **Modul 4 — Katalog Publik (`FR-04`)**: `GET /categories`, `GET /products` (filter `q`, `id_kategori`, `kecamatan`, `min_harga`, `max_harga`, `id_penjual`, `sort`, paginasi), `GET /products/{id}` *(lolos `bun test`)*.
- [x] **Modul 5 — Chat (`FR-05`)**: `GET/POST /conversations`, `GET/POST /conversations/{id}/messages` (dukung `?after_id=`), `PATCH /conversations/{id}/read` *(lolos `bun test`)*.
- [x] **Modul 6 — Pesanan (`FR-06`)**: `POST /orders` (*lock harga satuan + lock stok atomik `FOR UPDATE` + validasi 1 penjual*), `GET /orders`, `GET /orders/{id}`, `GET /seller/orders`, `PATCH /seller/orders/{id}/agree` (titik temu + jadwal), `PATCH /seller/orders/{id}/dispatch`, `PATCH /orders/{id}/confirm-received`, `PATCH /orders/{id}/cancel` (kembalikan stok) *(lolos `bun test`)*.
- [x] **Modul 8 — Ulasan (`FR-08`)**: `GET /products/{id}/reviews`, `POST /order-items/{id_item}/review` (validasi pesanan `selesai` & cegah duplikasi `409`) *(lolos `bun test`)*.

### Gelombang 2 — Endpoint Tier 2 (Pelengkap UAS)
- [x] **Modul 9 — Dashboard Penjual (`FR-09`)**: `GET /seller/dashboard` *(lolos `bun test`)*.
- [x] **Modul 11 — Notifikasi (`FR-11`)**: `GET /notifications`, `GET /notifications/unread-count`, `PATCH /notifications/{id}/read`, `PATCH /notifications/read-all` *(pemicu in-app otomatis aktif pada transaksi Verifikasi, Kurasi Produk, Chat, Pesanan, Laporan & Pembayaran; email Brevo opsional pakai `MAIL_MODE=log` saat dev lokal)*.
- [x] **Modul 10b — Laporan Ketidaksesuaian (`FR-12`)**: `POST/GET /reports`, `GET /reports/{id}/evidence` *(disk privat `backend/storage/private/reports/`)*, `GET /admin/reports`, `PATCH /admin/reports/{id}` *(lolos `bun test`)*.
- [x] **Modul 7 — Pembayaran Sandbox (`FR-07`)**: `GET /payments/config`, `POST/GET /orders/{id}/payments`, `POST /orders/{id}/payments/sync` *(verifikasi langsung ke Midtrans Core Status API)*, & `POST /webhooks/payment` *(mendukung webhook resmi Midtrans SHA-512 dan fallback internal, retry setelah gagal/kedaluwarsa, lolos `bun test` 32/32)*.

---

## 4. Cara Mengetes Integrasi Backend ↔ Frontend di Lokal

Setelah menyelesaikan minimal Modul 1 & 4 di Backend:
1. Jalankan Backend di terminal 1:
   ```bash
   cd backend
   bun install
   bun run dev
   ```
   *(Pastikan PostgreSQL sudah berisi `database/schema.sql`, `database/seed_dummy.sql`, dan tabel `personal_access_tokens`.)*
2. Jalankan Frontend di terminal 2 dengan mematikan mode mock pada `frontend/.env.local`:
   ```env
   NEXT_PUBLIC_API_BASE_URL="http://localhost:8000/api/v1"
   NEXT_PUBLIC_STORAGE_BASE_URL="http://localhost:8000/storage"
   NEXT_PUBLIC_USE_MOCK_API="false"
   ```
   ```bash
   cd frontend
   npm run dev
   ```
3. Buka `http://localhost:3000`, tes login pakai akun dummy seeder, lalu perbarui kolom **Tersambung BE?** pada [FRONTEND_ROADMAP.md](./FRONTEND_ROADMAP.md).
4. Ekspor Postman Collection ke `docs/postman/banjarmasin-green-market.postman_collection.json` (pastikan tanpa token/key asli!) sebagai bukti pengujian QA & UAS.

---

## 5. Checklist Jebakan Umum yang Harus Dihindari Backend

- [ ] **Penamaan kolom & tipe Drizzle**: Pastikan properti kolom menggunakan `snake_case` persis sesuai `DATABASE.md` (`dibuat_pada`, `diperbarui_pada`, `id_pengguna`, dll.) dan tangani nilai `NUMERIC(14,2)` / `BIGINT` (`postgres.js` bisa mengembalikan string sehingga perlu dikonversi ke `Number` sebelum dikirim JSON).
- [ ] **Denormalisasi `status_verifikasi`**: Selalu update `verifikasi_penjual` dan `profil_penjual` di dalam satu `db.transaction()`.
- [ ] **Perhitungan harga di server**: Jangan pernah mengambil `harga_satuan`, `subtotal`, atau `total_harga` dari body request client saat `POST /orders`.
- [ ] **Dokumen identitas privat**: Jangan taruh berkas KTP/identitas penjual di `backend/storage/public/` — simpan di `backend/storage/private/verifications/` dan layani lewat endpoint terproteksi khusus pemilik & admin.
- [ ] **Pesan validasi Bahasa Indonesia**: Kustomisasi pesan error di setiap skema **Zod** (`{ message: '...' }`) agar Frontend bisa langsung menampilkan pesan error ramah pemula (NFR-01).
- [ ] **Kompatibilitas `multipart/form-data` & `_method=PUT`**: Pastikan handler edit produk menerima `PUT` langsung maupun `POST` dengan field `_method=PUT` bila klien mengirim form multipart.
