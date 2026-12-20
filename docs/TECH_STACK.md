# Tech Stack & Arsitektur Teknologi — Banjarmasin Green Market

Dokumen ini merinci seluruh teknologi, pustaka, layanan eksternal, dan infrastruktur yang digunakan pada proyek **Banjarmasin Green Market** sesuai **Proposal UTS (Subbab 2.4.1 & 2.5.8)** dan **Makalah Analisis & Desain (Subbab 2.6 & 2.7)**.

---

## 1. Ringkasan Arsitektur 4 Lapisan

Sesuai Gambar 2.4 (*Arsitektur Sistem Banjarmasin Green Market*):

1. **Lapisan Klien (*Client Layer*)**: Web app responsif **Next.js** + peta interaktif **Leaflet** (diakses via browser Chrome/Safari/Firefox pada Android, iOS, dan desktop).
2. **Lapisan Aplikasi (*Application Layer*)**: **Nginx** (web server, reverse proxy, terminasi HTTPS/TLS Let's Encrypt) + **Bun + Hono REST API** (*Layered Modular Monolith* berbasis TypeScript dengan Zod, Drizzle ORM, Opaque Bearer Token, & RBAC) pada 1 VPS + domain `.id`. *(Diperbarui dari baseline UTS Laravel via `CR-05` di [CHANGE_LOG.md](./CHANGE_LOG.md).)*
3. **Lapisan Data & Pencadangan (*Data & Backup Layer*)**: **PostgreSQL** (14 tabel relasional 3NF), penyimpanan berkas lokal VPS (foto produk, dokumen verifikasi, foto bukti laporan), serta pencadangan harian terjadwal (`cron job`) ke **Cloud Storage (200 GB)** dan salinan berkala ke **HDD eksternal (1 TB)**.
4. **Lapisan Layanan Eksternal (*External Services Layer*)**: **Payment Gateway (mode sandbox)** + webhook, **Brevo** (email transaksional), dan **OpenStreetMap (OSM)** sebagai penyedia *map tiles*.

---

## 2. Frontend Stack (Tanggung Jawab: Muhammad Ibnu Sina)

| Komponen | Teknologi | Alasan & Keterkaitan Kebutuhan |
| --- | --- | --- |
| **Framework Web** | **Next.js (App Router, v15+)** + **React 19** | Sesuai baseline UTS & Makalah Desain (*Next.js / React*); mendukung SSR/optimasi gambar untuk target load ≤ 3 detik di 4G (NFR-02). |
| **Bahasa** | **JavaScript (ES2023+ / `.js` & `.jsx`)** + JSDoc | Familiar untuk tim, selaras langsung dengan dokumen proyek, dilengkapi validasi skema `Zod` agar struktur data tetap konsisten dengan respons JSON Backend API. |
| **Styling** | **Tailwind CSS v4** | Mempercepat implementasi *Design System* yang ringan, konsisten, dan *mobile-first* (NFR-01, NFR-06). |
| **Form & Validasi** | **React Hook Form + Zod** | Validasi cepat di sisi klien (format wajib produk FR-03, input registrasi FR-01, rating FR-08) dengan pesan error Bahasa Indonesia. |
| **Data Fetching & State** | **TanStack Query (React Query)** + `fetch` wrapper | Caching katalog, invalidasi otomatis setelah mutasi, dan *background polling* ringan untuk Chat (FR-05) & Notifikasi (FR-11). |
| **Peta Interaktif** | **Leaflet (`leaflet` + `react-leaflet`) + OpenStreetMap** | Sesuai baseline UTS; tanpa biaya lisensi API peta; dimuat via `next/dynamic` (`ssr: false`). |
| **Ikon** | **Lucide React** | Ringan (*tree-shakeable*), bersih, seragam dengan estetika wireframe. |
| **Kompresi Foto Klien (Opsional)** | `browser-image-compression` | Mengurangi ukuran foto sebelum upload dari jaringan seluler 4G (NFR-02) sebelum dikompres ulang/divalidasi di backend. |
| **Testing Frontend (QA)** | ESLint (`npm run lint`), `npm run build`, Playwright/manual UAT | Mendukung pengujian fungsional, responsivitas, dan 10+ test case UAS. |

### Strategi Kerja Paralel Frontend → Backend (Agar Meringankan Backend)
Karena Frontend dikerjakan lebih dulu atau paralel dengan Backend:
1. **Modular API Service Layer**: Semua pemanggilan API dipusatkan di `frontend/src/lib/api-client.js` dan `frontend/src/services/*.service.js` dengan skema validasi Zod & konstanta yang mengikuti `docs/API_CONTRACT.md` 100%.
2. **Switchable Mock Adapter (`NEXT_PUBLIC_USE_MOCK_API=true`)**: Frontend dapat dikembangkan dan didemonstrasikan secara penuh menggunakan data dummy yang strukturnya **identik** dengan kontrak JSON Backend API. Saat Backend Bun siap, cukup ubah env menjadi `NEXT_PUBLIC_USE_MOCK_API=false` dan arahkan `NEXT_PUBLIC_API_BASE_URL` ke URL Bun + Hono API — **tanpa membongkar komponen UI**.

---

## 3. Backend Stack (Tanggung Jawab: Achmad Reihan Alfaiz)

> **Catatan Change Request (`CR-05`)**: Implementasi backend dialihkan dari **Laravel (PHP)** pada baseline UTS menjadi **Bun + TypeScript + Hono + Zod + Drizzle ORM** tanpa mengubah kontrak `/api/v1` maupun skema 14 tabel PostgreSQL 16 (lihat [CHANGE_LOG.md](./CHANGE_LOG.md)).

| Komponen | Teknologi | Alasan & Keterkaitan Kebutuhan |
| --- | --- | --- |
| **Runtime & Bahasa** | **Bun (v1.x) + TypeScript (`.ts`)** | Menjalankan TypeScript secara native tanpa *build step*, performa tinggi, hemat RAM di 1 VPS, serta menyediakan `Bun.password`, `bun test`, dan bundler bawaan. |
| **Framework API** | **Hono** (`hono` + `@hono/zod-openapi`) | Ringan, berbasis standar Web API (*Request/Response*), arsitektur *Layered Modular Monolith* (`Route → Middleware → Handler/Controller → Service → Repository/Schema`). |
| **Validasi Skema** | **Zod** | Satu ekosistem validasi yang sama dengan Frontend (NFR-08); pesan error dikustomisasi dalam Bahasa Indonesia (NFR-01). |
| **Autentikasi** | **Opaque Bearer Token** (tabel `personal_access_tokens`) + **`Bun.password`** | Token acak aman (`crypto.randomBytes(32)`) disimpan sebagai hash **SHA-256** di PostgreSQL agar mendukung `POST /auth/logout` (*revoke*) layaknya Laravel Sanctum. Kata sandi di-hash dengan `Bun.password` (`bcrypt` / `argon2id`, kompatibel dengan seed bcrypt `database/seed_dummy.sql`). |
| **Otorisasi (RBAC)** | **Hono Middleware** (`requireAuth`, `requireActiveAccount`, `requireRole`, `requireVerifiedSeller`) | Menegakkan kontrol akses berbasis peran & kepemilikan data (NFR-04). |
| **ORM & Transaksi** | **Drizzle ORM + `postgres.js`** | Type-safe, ringan, langsung memetakan 14 tabel PostgreSQL 16 pada `database/schema.sql`, serta mendukung `db.transaction()` dan row-level locking (`SELECT ... FOR UPDATE`). |
| **Optimasi Gambar** | **`sharp`** | Mengompres & mengubah ukuran foto produk/bukti laporan ke WebP/JPEG teroptimasi saat upload (NFR-02). |
| **Dokumentasi API** | **`@hono/zod-openapi` + Scalar / Swagger UI** | Menghasilkan spesifikasi OpenAPI 3.0 otomatis langsung dari skema Zod (NFR-07) untuk integrasi FE & pengujian QA/Postman. |
| **Testing Backend** | **`bun test`** | Test runner bawaan Bun untuk unit test service & integration test endpoint REST API (bukti QA UAS). |
| **Pembayaran (FR-07)** | **Midtrans Snap/Core API (Mode Sandbox)** *(atau Xendit Sandbox)* | Mode sandbox gratis (Rp0 di RAB), mendukung webhook status via HTTP `fetch` & verifikasi `signature_key`, dan platform tidak pernah menyimpan data kartu (NFR-04). |
| **Email Transaksional (FR-11)** | **Brevo Transactional API v3 (`fetch`) / SMTP (`nodemailer`)** — Paket Gratis | Mengirim notifikasi email status pesanan/verifikasi sebagai pelengkap notifikasi *in-app* (di lokal pakai `MAIL_MODE=log`). |
| **Chat Realtime vs Polling (FR-05)** | **REST API + Polling (default MVP)** atau **Bun Native WebSocket (opsional)** | Catatan penting di bawah: Makalah 2 Studi Kasus menyebut WebSocket, sedangkan Makalah Analisis & Desain (Gambar 2.4 & Tabel 2.19) menggunakan REST API. |

> ### Catatan Arsitektur Chat (Untuk Diskusi FE–BE & Change Log UAS)
> - **Rekomendasi Praktis (1 VPS & Deadline UAS)**: Gunakan **REST API** (`GET /conversations/{id}/messages?after_id=...`) dengan *short polling* 3–5 detik di Frontend (via TanStack Query `refetchInterval`) saat jendela chat aktif. Ini 100% sesuai Diagram Arsitektur Makalah Analisis & Desain (Gambar 2.4), hemat RAM VPS, dan mudah diuji di Postman.
> - **Opsi Upgrade**: Jika Backend ingin menambahkan realtime push, **Bun Native WebSocket** (terintegrasi langsung di Hono) dapat dipasang sebagai layer tambahan di atas endpoint REST yang sama tanpa mengubah struktur database `percakapan` & `pesan`.

---

## 4. Database Stack (Tanggung Jawab: Nadya Ramadhani)

| Komponen | Teknologi | Detail |
| --- | --- | --- |
| **DBMS** | **PostgreSQL 16** | Sesuai baseline UTS & Makalah Desain; mendukung `BIGINT GENERATED ALWAYS AS IDENTITY`, `TIMESTAMPTZ`, `NUMERIC(14,2)`, dan `CHECK` constraint ketat. |
| **Migrasi & Seeding** | **`database/schema.sql` + `seed_dummy.sql`** (serta Drizzle Schema / `drizzle-kit` sebagai sinkronisasi TS) | Memastikan skema 14 tabel PostgreSQL konsisten di lingkungan lokal semua anggota tim, staging, dan produksi. |
| **Backup & Pemulihan** | `pg_dump` + `rsync` via **Cron Job** harian | Disinkronkan ke Cloud Storage (200 GB) dan salinan berkala ke HDD eksternal 1 TB (NFR-03). |

---

## 5. Infrastruktur, Tooling & Lingkungan Demo UAS

| Aspek | Rencana Produksi (Baseline UTS) | Lingkungan Demo UAS (Lokal / Staging) |
| --- | --- | --- |
| **Server** | 1 VPS Ubuntu 24.04 LTS (data center Indonesia) | Lokal (`localhost:3000` FE & `localhost:8000` BE) atau VPS/staging gratis (mis. Vercel untuk FE + Railway/VPS untuk BE & PostgreSQL) — sesuai aturan UAS Bab B: *"Proyek tidak harus dipasang pada server produksi publik."* |
| **Web Server & TLS** | Nginx Reverse Proxy + Let's Encrypt TLS + Domain `.id` | HTTPS otomatis (Vercel/Cloudflare) atau `http://localhost` saat demo lokal |
| **Penyimpanan Berkas** | Direktori lokal VPS (`backend/storage/public`) dilayani via route statis `/storage/*` (dan `backend/storage/private` khusus dokumen sensitif) | Sama, mudah dipindahkan ke S3/Object Storage (atau `Bun.S3Client` bawaan Bun) tanpa mengubah kontrak API |
| **Version Control** | GitHub Organization (repositori terdokumentasi, tanpa credential) | GitHub repo dengan `.env.example` — **DILARANG** commit `.env`, API key, token, atau password |
| **API Testing** | Postman Collection + OpenAPI Spec | Postman collection diekspor ke folder `/docs/postman/` sebagai bukti pengujian |
| **Desain UI/UX** | Figma Starter | Wireframe & prototipe Figma Kelompok 5 |

---

## 6. Variabel Lingkungan (`.env.example`)

### Frontend (`frontend/.env.example`)
```env
NEXT_PUBLIC_APP_NAME="Banjarmasin Green Market"
NEXT_PUBLIC_API_BASE_URL="http://localhost:8000/api/v1"
NEXT_PUBLIC_STORAGE_BASE_URL="http://localhost:8000/storage"
NEXT_PUBLIC_USE_MOCK_API="true"
NEXT_PUBLIC_DEFAULT_MAP_LAT="-3.3194"
NEXT_PUBLIC_DEFAULT_MAP_LNG="114.5908"
NEXT_PUBLIC_DEFAULT_MAP_ZOOM="13"
```

### Backend (`backend/.env.example`)
```env
APP_NAME="Banjarmasin Green Market API"
NODE_ENV=development
PORT=8000
APP_URL=http://localhost:8000
APP_TIMEZONE=Asia/Makassar
FRONTEND_URL=http://localhost:3000

DATABASE_URL="postgres://postgres:password@127.0.0.1:5432/banjarmasin_green_market"

# Token Autentikasi (Opaque Bearer Token disimpan sebagai SHA-256 di personal_access_tokens)
TOKEN_EXPIRES_DAYS=7

# Direktori Penyimpanan Berkas
STORAGE_PUBLIC_DIR=./storage/public
STORAGE_PRIVATE_DIR=./storage/private

# Payment Gateway (Sandbox - isi di .env lokal, JANGAN commit key asli)
PAYMENT_GATEWAY_PROVIDER=midtrans
PAYMENT_GATEWAY_IS_PRODUCTION=false
PAYMENT_GATEWAY_SERVER_KEY=
PAYMENT_GATEWAY_CLIENT_KEY=

# Brevo Transactional Email (Opsional di lokal; pakai MAIL_MODE=log untuk dev)
MAIL_MODE=log
BREVO_API_KEY=
MAIL_FROM_ADDRESS=noreply@banjarmasingreenmarket.id
MAIL_FROM_NAME="Banjarmasin Green Market"
```
