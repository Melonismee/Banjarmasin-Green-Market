# Panduan Singkat Tim (Setelah `git pull`) — Banjarmasin Green Market

Repositori GitHub: **`https://github.com/Melonismee/Banjarmasin-Green-Market.git`**

Dokumen ini sengaja dibuat singkat agar siapa pun di Kelompok 5 bisa langsung lanjut kerja setelah `git pull` tanpa ribet.

---

## 4 Aturan Inti Tim

1. **Kerjakan di folder peran masing-masing** *(anti merge conflict)*:
   - `frontend/` → **Muhammad Ibnu Sina** (Next.js)
   - `backend/` → **Achmad Reihan Alfaiz** (Laravel API)
   - `database/` → **Nadya Ramadhani** (PostgreSQL DDL, seed, backup)
   - `docs/` → Bersama (update kalau ada ubahan kontrak API/DB)
   - `konteks/` → Arsip PDF UTS/UAS (**jangan diubah**)
2. **Ikuti satu kontrak yang sama**: Nama tabel/kolom ikut [docs/DATABASE.md](./docs/DATABASE.md), endpoint & JSON ikut [docs/API_CONTRACT.md](./docs/API_CONTRACT.md).
3. **Dilarang keras commit rahasia**: Jangan pernah push `.env`, password, token, atau API key (aturan wajib UAS MPTI). Cek `git status` sebelum commit.
4. **Selesai 1 progres → centang `[x]` → langsung `git push`**:
   - FE: centang di [docs/FRONTEND_ROADMAP.md](./docs/FRONTEND_ROADMAP.md)
   - DB/BE: centang di [docs/BACKEND_HANDOFF.md](./docs/BACKEND_HANDOFF.md)
   - Kalau ada ubahan dari rencana UTS, catat 1 baris di [docs/CHANGE_LOG.md](./docs/CHANGE_LOG.md).

---

## Alur Git Sederhana (Tanpa Birokrasi Ribet)

Cukup gunakan `main` (atau 1 branch per peran: `fe`, `be`, `db` bila ingin terpisah lalu merge ke `main` saat stabil).

### Pertama Kali Clone
```bash
git clone https://github.com/Melonismee/Banjarmasin-Green-Market.git
cd Banjarmasin-Green-Market
```

### Rutinitas Setiap Mulai & Selesai Kerja
```bash
# 1. Tarik update terbaru sebelum ngoding
git pull origin main

# 2. Kerjakan 1 progres di folder masing-masing & tes lokal
#    - FE: npm run lint / npm run build
#    - BE: php artisan test / cek Postman

# 3. Centang [x] di docs/FRONTEND_ROADMAP.md atau docs/BACKEND_HANDOFF.md

# 4. Pastikan tidak ada .env/secret, lalu commit & langsung push
git status
git add .
git commit -m "feat(fe): selesaikan halaman katalog dan filter"
git push origin main
```

> Format pesan commit sederhana: `feat(fe): ...`, `feat(be): ...`, `feat(db): ...`, `fix(...): ...`, `docs: ...`. Dilarang `git push --force` ke `main`.

---

## Menjalankan Proyek di Lokal (Setelah `git pull`)

### 1. Database (`database/`)
```bash
createdb banjarmasin_green_market
psql -U postgres -d banjarmasin_green_market -f database/schema.sql
psql -U postgres -d banjarmasin_green_market -f database/seed_dummy.sql
```

### 2. Frontend (`frontend/`)
```bash
cd frontend
Copy-Item .env.example .env.local   # Mac/Linux: cp .env.example .env.local
npm install
npm run dev                         # http://localhost:3000
```
- Backend belum jalan? Set `NEXT_PUBLIC_USE_MOCK_API="true"` di `.env.local`.
- Backend sudah jalan? Ubah ke `NEXT_PUBLIC_USE_MOCK_API="false"`.

### 3. Backend (`backend/`)
```bash
cd backend
Copy-Item .env.example .env         # Mac/Linux: cp .env.example .env
composer install
php artisan key:generate
php artisan storage:link
php artisan migrate:fresh --seed
php artisan serve                   # http://localhost:8000/api/v1
```
