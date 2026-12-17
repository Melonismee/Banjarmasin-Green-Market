# Panduan Estafet Backend & Database (Setelah `git pull`)

Dokumen ini ditujukan khusus untuk **Backend Developer (`Achmad Reihan Alfaiz`)** dan **Database Engineer (`Nadya Ramadhani`)** agar dapat langsung membangun database PostgreSQL dan Laravel REST API tanpa menebak-nebak kebutuhan Frontend.

> **Aturan Wajib Progres & GitHub Push (`https://github.com/Melonismee/Banjarmasin-Green-Market.git`)**:
> Setiap selesai mengerjakan 1 modul/checklist di bawah dan lolos uji lokal (`php artisan test` / Postman), **WAJIB langsung centang (`- [ ]` → `- [x]`)**, perbarui kolom **Tersambung BE?** di [FRONTEND_ROADMAP.md](./FRONTEND_ROADMAP.md) jika sudah terintegrasi, lalu **langsung `git commit` & `git push` ke GitHub**.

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
- [x] `database/schema.sql` — DDL PostgreSQL 16 lengkap (14 tabel 3NF, constraint, & indeks performa).
- [x] `database/seed_dummy.sql` — Data dummy realistis Kota Banjarmasin siap demo & UAT.
- [x] `database/backup/backup_daily.sh` — Skrip backup harian (`pg_dump` + `rsync` + `rclone`).

Langkah yang masih perlu dijalankan di mesin lokal/server:
- [ ] Buat database lokal PostgreSQL 16 bernama `banjarmasin_green_market` dan verifikasi eksekusi `schema.sql` + `seed_dummy.sql` (atau sinkronkan ke `backend/database/migrations/` sesuai urutan FK di bawah).
- [ ] Lakukan uji pemulihan (*restore test*) dan simpan bukti tangkapan layar untuk laporan UAS (NFR-03).

Urutan ketergantungan Foreign Key (untuk migrasi Laravel agar `php artisan migrate:fresh` tidak gagal):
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
15. `personal_access_tokens` *(bawaan Laravel Sanctum)*

---

## 3. Langkah 2 — Urutan Pembangunan Endpoint Backend (`Achmad Reihan Alfaiz`)

Kerjakan berdasarkan **Gelombang** agar sesuai prioritas demo UAS (Tier 1 dulu baru Tier 2):

### Fondasi Laravel (Hari 1–2)
- [ ] Inisialisasi Laravel 11/12 di `backend/` + koneksi PostgreSQL + `APP_TIMEZONE=Asia/Makassar`.
- [ ] Pasang **Laravel Sanctum**, **Intervention Image v3**, dan **Dedoc Scramble** (atau L5-Swagger) untuk OpenAPI otomatis.
- [ ] Konfigurasi `config/cors.php` agar mengizinkan `http://localhost:3000` (dan URL staging).
- [ ] Buat `app/Support/ApiResponse.php` (envelope `{ success, message, data, meta, errors }` sesuai [API_CONTRACT.md](./API_CONTRACT.md)).
- [ ] Buat 7 Enum status (`app/Enums/*.php`) dan 3 Middleware (`EnsureUserHasRole`, `EnsureAccountIsActive`, `EnsureSellerIsVerified`).
- [ ] Buat 14 Model Eloquent di `app/Models/` (ingat set `$table`, `$primaryKey`, dan `const CREATED_AT = 'dibuat_pada'` sesuai nama kolom Bahasa Indonesia pada `DATABASE.md`!).

### Gelombang 1 — Endpoint Tier 1 (Wajib Penuh untuk Demo UAS)
Kerjakan berurutan agar bisa langsung diintegrasikan per modul dengan Frontend:
- [ ] **Modul 1 — Autentikasi (`FR-01`)**: `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `PUT /profile`.
- [ ] **Modul 2 — Verifikasi Penjual (`FR-02`)**: `GET /seller/verification`, `POST /seller/verification` *(simpan dokumen di disk private!)*.
- [ ] **Modul 10a — Admin Verifikasi & Kurasi (`FR-02`, `FR-10`)**: `GET /admin/dashboard`, `GET /admin/verifications`, `PATCH /admin/verifications/{id}` *(sinkronkan `profil_penjual.status_verifikasi` dalam `DB::transaction`)*.
- [ ] **Modul 3 — Produk Penjual (`FR-03`)**: `GET/POST/PUT /seller/products`, `PATCH /seller/products/{id}/deactivate`, plus kompresi gambar WebP/JPEG via `ImageOptimizationService` & `PATCH /admin/products/{id}/moderate`.
- [ ] **Modul 4 — Katalog Publik (`FR-04`)**: `GET /categories`, `GET /products` (filter `q`, `id_kategori`, `kecamatan`, `min_harga`, `max_harga`, `sort`, paginasi), `GET /products/{id}`.
- [ ] **Modul 5 — Chat (`FR-05`)**: `GET/POST /conversations`, `GET/POST /conversations/{id}/messages` (dukung `?after_id=`), `PATCH /conversations/{id}/read`.
- [ ] **Modul 6 — Pesanan (`FR-06`)**: `POST /orders` (*lock harga satuan + lock stok atomik + validasi 1 penjual*), `GET /orders`, `GET /orders/{id}`, `GET /seller/orders`, `PATCH /seller/orders/{id}/agree` (titik temu + jadwal), `PATCH /seller/orders/{id}/dispatch`, `PATCH /orders/{id}/confirm-received`, `PATCH /orders/{id}/cancel` (kembalikan stok).
- [ ] **Modul 8 — Ulasan (`FR-08`)**: `GET /products/{id}/reviews`, `POST /order-items/{id_item}/review` (validasi pesanan `selesai` & cegah duplikasi `409`).

### Gelombang 2 — Endpoint Tier 2 (Pelengkap UAS)
- [ ] **Modul 9 — Dashboard Penjual (`FR-09`)**: `GET /seller/dashboard`.
- [ ] **Modul 11 — Notifikasi (`FR-11`)**: `GET /notifications`, `GET /notifications/unread-count`, `PATCH /notifications/{id}/read`, `PATCH /notifications/read-all` + pemicu di `NotificationService` (email Brevo pakai `MAIL_MAILER=log` saat dev lokal).
- [ ] **Modul 10b — Laporan Ketidaksesuaian (`FR-12`)**: `POST/GET /reports`, `GET /admin/reports`, `PATCH /admin/reports/{id}`.
- [ ] **Modul 7 — Pembayaran Sandbox (`FR-07`)**: `POST/GET /orders/{id}/payments`, `POST /webhooks/payment` (verifikasi signature key).

---

## 4. Cara Mengetes Integrasi Backend ↔ Frontend di Lokal

Setelah menyelesaikan minimal Modul 1 & 4 di Backend:
1. Jalankan Backend di terminal 1:
   ```bash
   cd backend
   php artisan migrate:fresh --seed
   php artisan serve
   ```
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

- [ ] **Nama kolom Eloquent**: Tabel memakai `dibuat_pada` & `diperbarui_pada` (bukan `created_at` / `updated_at`) — pastikan dikonfigurasi di setiap Model agar Laravel tidak error *column not found*.
- [ ] **Denormalisasi `status_verifikasi`**: Selalu update `verifikasi_penjual` dan `profil_penjual` di dalam satu `DB::transaction()`.
- [ ] **Perhitungan harga di server**: Jangan pernah mengambil `harga_satuan`, `subtotal`, atau `total_harga` dari body request client saat `POST /orders`.
- [ ] **Dokumen identitas privat**: Jangan taruh berkas KTP/identitas penjual di `storage/app/public/` — simpan di `storage/app/private/verifications/` dan layani lewat endpoint terproteksi khusus pemilik & admin.
- [ ] **Pesan validasi Bahasa Indonesia**: Pasang bahasa `id` atau tulis pesan kustom di `FormRequest::messages()` agar Frontend bisa langsung menampilkan pesan error ke pengguna (NFR-01).
