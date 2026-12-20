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

> **Status saat ini**: **Fondasi + Modul 1 (Autentikasi & Profil `FR-01`) selesai** (`POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `PUT /profile`; lolos `bun run typecheck` & `bun test` 14/14). Siap lanjut **Modul 2 (Verifikasi Penjual `FR-02`)** & uji integrasi PostgreSQL lokal.
