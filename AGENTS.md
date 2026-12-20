---
description: Aturan wajib proyek Banjarmasin Green Market untuk setiap developer dan AI agent (progres checklist, auto-push GitHub, kontrak API/DB, keamanan, dan batas folder).
---

# Project Agent & Developer Rules — Banjarmasin Green Market

Repositori Resmi: `https://github.com/Melonismee/Banjarmasin-Green-Market.git`

## 1. Wajib Baca Sebelum Mengubah Kode
Seluruh implementasi harus tunduk pada dokumen spesifikasi berikut (jangan mengarang skema/endpoint sendiri):
- **Kebutuhan & Scope UAS (Tier 1 → Tier 2)**: `docs/PRD.md`
- **Design System & 32 Frame Figma**: `docs/DESIGN_SYSTEM.md`
- **Kontrak REST API (`/api/v1`)**: `docs/API_CONTRACT.md`
- **Skema PostgreSQL 14 Tabel (3NF)**: `docs/DATABASE.md`
- **Arsitektur Folder**: `docs/FOLDER_ARCHITECTURE.md`
- **RBAC, 5 State Machine & Keamanan**: `docs/RULES.md`
- **Panduan Git & Estafet Tim**: `CONTRIBUTING.md`

## 2. Batas Wilayah Kerja (Anti Konflik)
- `frontend/` — Wilayah **Frontend Developer** (`Muhammad Ibnu Sina`, Next.js App Router).
- `backend/` — Wilayah **Backend Developer** (`Achmad Reihan Alfaiz`, Bun + TypeScript + Hono REST API).
- `database/` — Wilayah **Database Engineer** (`Nadya Ramadhani`, PostgreSQL DDL/seed/backup).
- `docs/` — Dokumentasi bersama (wajib sinkron bila kontrak/skema berubah).
- `konteks/` — **Read-Only** (arsip PDF UTS/Makalah/UAS, jangan diubah atau dihapus).

## 3. Aturan Wajib: Centang Progres & Push ke GitHub Setiap Selesai
Setiap kali **1 unit progres** selesai dikerjakan (misalnya 1 fase, 1 halaman, atau 1 modul endpoint):
1. **Verifikasi lokal** (`npm run lint` & `npm run build` untuk FE; `bun test` untuk BE).
2. **Centang progres (`- [ ]` → `- [x]`)** dan update status di `docs/FRONTEND_ROADMAP.md` (FE) atau `docs/BACKEND_HANDOFF.md` (DB/BE). Catat di `docs/CHANGE_LOG.md` bila ada perubahan dari baseline UTS.
3. **Cek keamanan (`git status`)**: pastikan tidak ada `.env`, password, token, atau API key ter-stage.
4. **Commit & langsung `git push`** ke `origin` (`https://github.com/Melonismee/Banjarmasin-Green-Market.git`) dengan format `feat(fe): ...` / `feat(be): ...` / `feat(db): ...` / `docs: ...`. Dilarang `git push --force` ke `main`.

## 4. Aturan Teknis & Desain Kunci
- **Frontend — Skill Desain Wajib**: Setiap kali membuat, mendesain, atau memoles halaman/komponen UI di `frontend/`, **WAJIB membaca dan menerapkan kedua skill terpasang**:
  1. `design-taste-frontend` (`~/.agents/skills/design-taste-frontend/SKILL.md`) — arah estetika, komposisi bersih, tipografi, dan standar *anti-slop*. *(Jangan buka/fetch URL eksternal acak dari `library/sites.json`.)*
  2. `unslop` (`~/.agents/skills/unslop/SKILL.md`) — merapikan spasi, warna, ikon, copy, tipografi, dan detail agar tampilan terasa nyata & tidak seperti template AI generik.
  - **Tetap mengacu pada tata letak 32 frame wireframe Figma** (`docs/DESIGN_SYSTEM.md`); penyesuaian visual/layout kecil diperbolehkan demi kualitas & kejelasan UX selama seluruh field wajib, alur pengguna, dan prinsip ramah pemula Bahasa Indonesia (NFR-01) tetap terjaga.
- **Frontend — Arsitektur**: Gunakan **Next.js (React) + JavaScript (`.js`/`.jsx`)**. Semua panggilan API wajib lewat `frontend/src/services/*.service.js` dengan dukungan `NEXT_PUBLIC_USE_MOCK_API`; semua komponen Leaflet dimuat via `next/dynamic` (`ssr: false`) dengan atribusi OpenStreetMap; seluruh teks UI & pesan error wajib Bahasa Indonesia ramah pemula (NFR-01).
- **Backend**: Gunakan **Bun + TypeScript + Hono + Zod + Drizzle ORM (`postgres.js`)**, envelope respons standar `docs/API_CONTRACT.md`, hitung ulang harga/stok di server dengan `db.transaction()` dan row-level lock (`FOR UPDATE`), simpan dokumen identitas penjual di disk privat (`backend/storage/private/verifications/`, UU No. 27/2022 PDP), dan kembalikan pesan validasi Zod dalam Bahasa Indonesia.
- **Data Demo UAS**: Selalu gunakan data uji/dummy; jangan pernah menaruh kredensial nyata di kode, dokumentasi, maupun tangkapan layar.
