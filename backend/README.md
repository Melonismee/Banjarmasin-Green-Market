# Backend — Banjarmasin Green Market (Bun + Hono REST API)

Folder ini merupakan wilayah kerja **Backend Developer (`Achmad Reihan Alfaiz`)**.

## Panduan Cepat Setelah `git pull`
1. Ikuti panduan estafet langkah demi langkah di [docs/BACKEND_HANDOFF.md](../docs/BACKEND_HANDOFF.md).
2. Struktur *Layered Modular Monolith* (5 lapisan, 12 modul) ada di [docs/FOLDER_ARCHITECTURE.md](../docs/FOLDER_ARCHITECTURE.md).
3. Seluruh endpoint, payload request, dan format JSON response wajib mengikuti [docs/API_CONTRACT.md](../docs/API_CONTRACT.md).
4. Matriks RBAC, 5 *state machine*, dan aturan keamanan/PDP ada di [docs/RULES.md](../docs/RULES.md).

## Menjalankan di Lokal
```bash
Copy-Item .env.example .env   # Mac/Linux: cp .env.example .env
bun install
bun run dev                   # http://localhost:8000/api/v1/health
bun run typecheck             # Cek tipe TypeScript
bun test                      # Jalankan unit test fondasi
```

> **Status saat ini**: **Fondasi + Modul 1 (`FR-01`) + Modul 2 (`FR-02`) selesai** (`POST /auth/*`, `PUT /profile`, `GET/POST /seller/verification`, `GET /verifications/:id/document`; `database/schema.sql` sudah memuat `personal_access_tokens` & `seed_dummy.sql` kompatibel `Bun.password`; lolos `bun run typecheck` & `bun test` 17/17). Siap lanjut **Modul 10a (Admin Verifikasi & Dasbor)** atau **Modul 4 (Katalog Publik)**.
