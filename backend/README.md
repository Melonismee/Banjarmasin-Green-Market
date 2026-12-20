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

> **Status saat ini**: **Seluruh Gelombang 1 (Tier 1 Demo UAS) Selesai!** (Fondasi + Modul 1 `FR-01` + Modul 2 `FR-02` + Modul 3 `FR-03` + Modul 4 `FR-04` + Modul 5 `FR-05` + Modul 6 `FR-06` + Modul 8 `FR-08` + Modul 10a `FR-02`/`FR-10`; lolos `bun run typecheck` & `bun test` 25/25). Siap lanjut **Gelombang 2 (Tier 2: Modul 9, 11, 10b, 7)** & uji integrasi PostgreSQL 16 lokal.
