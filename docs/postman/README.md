# Postman Collection — Banjarmasin Green Market (`/api/v1`)

Folder ini berisi koleksi Postman resmi untuk menguji seluruh endpoint REST API Bun + Hono sesuai [docs/API_CONTRACT.md](../API_CONTRACT.md).

## Cara Import & Menggunakan di Postman
1. Buka aplikasi **Postman** → klik **Import** → pilih file [`Banjarmasin_Green_Market.postman_collection.json`](./Banjarmasin_Green_Market.postman_collection.json).
2. Pastikan variabel koleksi `base_url` mengarah ke server Bun + Hono lokal Anda (default: `http://localhost:8000/api/v1`).
3. Jalankan request **`01. Autentikasi & Profil → Login`** memakai salah satu akun uji dari `database/seed_dummy.sql` (kata sandi: `password`):
   - **Pembeli**: `pembeli1@demo.bgm.id`
   - **Penjual Terverifikasi**: `bahagia@demo.bgm.id`
   - **Penjual Menunggu**: `basirih@demo.bgm.id`
   - **Admin**: `admin@demo.bgm.id`
4. Script *Tests* bawaan pada request Login & Register otomatis menyimpan `data.token` ke variabel `{{token}}` sehingga seluruh endpoint terproteksi langsung bisa dijalankan tanpa menyalin Bearer token secara manual.

> **Keamanan**: Jangan pernah melakukan `git commit` nilai token nyata, API key payment gateway, atau kredensial produksi ke dalam file koleksi ini.
