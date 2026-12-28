# Banjarmasin Green Market — Dokumentasi & Workspace Proyek

**Banjarmasin Green Market** adalah platform marketplace berbasis web (*multi-vendor*) yang mempertemukan **Bank Sampah, Kelompok Swadaya Masyarakat (KSM), dan UMKM pengolah limbah organik** di Kota Banjarmasin dengan pembeli lokal (petani perkotaan, pelaku tanaman hias, peternak/pembudidaya, UMKM, dan warga).

Proyek ini dikembangkan oleh **Kelompok 5 — Program Studi S1 Teknologi Informasi, Fakultas Teknik, Universitas Lambung Mangkurat (ULM)** sebagai kelanjutan terpadu dari Proposal UTS menuju implementasi prototipe dan laporan akhir UAS Mata Kuliah **Manajemen Proyek Teknologi Informasi (MPTI)**.

---

## Mulai Cepat Setelah `git pull` dari GitHub

- **Repositori GitHub Resmi**: `https://github.com/Melonismee/Banjarmasin-Green-Market.git`
- **Baru bergabung / baru `git pull`?** Baca **[CONTRIBUTING.md](./CONTRIBUTING.md)** (5 menit) untuk aturan branch, cara menjalankan lokal, dan pembagian wilayah folder.
- **Aturan Wajib Progres**: Setiap satu progres selesai dikerjakan & terverifikasi lokal, **WAJIB centang (`[x]`)** di roadmap terkait lalu **langsung `git commit` & `git push` ke GitHub**.
- **Frontend (`Muhammad Ibnu Sina`)**: Ikuti checklist tahapan kerja di **[docs/FRONTEND_ROADMAP.md](./docs/FRONTEND_ROADMAP.md)** dan kerjakan di folder `frontend/`.
- **Backend (`Achmad Reihan Alfaiz`) & Database (`Nadya Ramadhani`)**: Ikuti urutan migrasi & gelombang endpoint di **[docs/BACKEND_HANDOFF.md](./docs/BACKEND_HANDOFF.md)** dan gunakan **[Postman Collection](./docs/postman/Banjarmasin_Green_Market.postman_collection.json)** untuk menguji API.
- **QA & Testing (`Ahmad Alif Pratama Putra`)**: Jalankan 14 skenario uji (`TC-01` s.d. `TC-14`) dan catat hasil pengujian di **[docs/QA_TEST_PLAN.md](./docs/QA_TEST_PLAN.md)**.

---

## Pratinjau Antarmuka (Semua Peran)

Antarmuka dibangun dengan **Next.js (React, App Router) + JavaScript + Tailwind CSS v4** menggunakan palet limbah organik & lingkungan, mendukung seluruh 20 rute aplikasi (Tier 1 & Tier 2) pada desktop maupun layar seluler (`360px`–`430px`).

| Pengunjung / Publik — Katalog & Filter 5 Kecamatan (`/`) | Publik — Detail Produk, Galeri & Ulasan (`/produk/[id]`) |
| :---: | :---: |
| ![Katalog Produk Publik](./docs/screenshots/01-katalog-publik.png) | ![Detail Produk](./docs/screenshots/02-detail-produk.png) |

| Pembeli — Detail Pesanan, Peta Titik Temu & Pembayaran Sandbox (`/pesanan/[id]`) | Penjual Terverifikasi — Dasbor Rekap & Persediaan (`/penjual/dasbor`) |
| :---: | :---: |
| ![Detail Pesanan dan Pembayaran Sandbox](./docs/screenshots/03-pembeli-pesanan.png) | ![Dasbor Penjual](./docs/screenshots/04-penjual-dasbor.png) |

| Admin — Verifikasi Mitra, Kurasi Produk & Laporan (`/admin/moderasi`) | Tampilan Seluler Responsif (`390px`, NFR-06) |
| :---: | :---: |
| ![Verifikasi dan Moderasi Admin](./docs/screenshots/05-admin-moderasi.png) | <img src="./docs/screenshots/06-mobile-katalog.png" alt="Tampilan Katalog Seluler" width="240" /> |

---

## Struktur Folder Repositori

```text
c:\MPTI\
├── README.md                 # Indeks utama proyek (dokumen ini)
├── AGENTS.md                 # Aturan otomatis untuk AI Agent & Developer (centang progres + push GitHub)
├── CONTRIBUTING.md           # Aturan Git, setup lokal setelah git pull, & etika handoff
├── .gitignore                # Proteksi .env, kredensial, node_modules, vendor, & backup dump
├── docs/                     # Seluruh spesifikasi produk, desain, DB, API, roadmap & change log
│   ├── PRD.md
│   ├── DESIGN_SYSTEM.md
│   ├── TECH_STACK.md
│   ├── FOLDER_ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── API_CONTRACT.md
│   ├── RULES.md
│   ├── FRONTEND_ROADMAP.md
│   ├── BACKEND_HANDOFF.md
│   ├── QA_TEST_PLAN.md       # 14 Test Case QA (TC-01..TC-14), Defect Log & Traceability UAS
│   ├── CHANGE_LOG.md
│   ├── postman/              # Koleksi Postman siap impor untuk seluruh endpoint /api/v1
│   └── screenshots/          # Tangkapan layar UI representatif per peran untuk README & laporan
├── frontend/                 # Aplikasi Next.js (Wilayah Frontend Developer)
├── backend/                  # Bun + Hono REST API (Wilayah Backend Developer)
├── database/                 # Skrip DDL PostgreSQL, seed dummy & backup (Wilayah Database Engineer)
└── konteks/                  # Arsip referensi PDF UTS, Makalah Desain, & Ketentuan UAS (Read-Only)
```

---

## Indeks Lengkap Dokumentasi

| Dokumen | Fokus Utama | Target Utama Tim |
| --- | --- | --- |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | Cara lanjut kerja setelah `git pull`, aturan branch/PR, menjalankan lokal, & serah terima | Seluruh Tim |
| [docs/FRONTEND_ROADMAP.md](./docs/FRONTEND_ROADMAP.md) | Tahapan kerja Frontend (Fase 0–5), mapping 32 frame Figma, & tabel status Mock ↔ Live API | Frontend, Backend, PM |
| [docs/BACKEND_HANDOFF.md](./docs/BACKEND_HANDOFF.md) | Urutan skema 14 tabel PostgreSQL, gelombang endpoint Bun + Hono, & cara test integrasi ke FE | Backend & Database Engineer |
| [docs/PRD.md](./docs/PRD.md) | Konteks masalah, tujuan SMART, scope Tier 1/2/3 UAS, FR-01..FR-13, NFR-01..NFR-08, 15 user flow, traceability | Seluruh Tim |
| [docs/DESIGN_SYSTEM.md](./docs/DESIGN_SYSTEM.md) | Token warna Eco-Green, tipografi ramah pemula, komponen UI, & inventaris 32 frame Figma resmi | Frontend & QA |
| [docs/TECH_STACK.md](./docs/TECH_STACK.md) | Next.js, Bun + Hono, PostgreSQL, Leaflet+OSM, Payment Sandbox, Brevo, VPS, & `.env.example` | Frontend, Backend, DB |
| [docs/FOLDER_ARCHITECTURE.md](./docs/FOLDER_ARCHITECTURE.md) | Arsitektur folder Next.js App Router & Bun + Hono (*Layered Modular Monolith* 12 modul) | Frontend & Backend |
| [docs/DATABASE.md](./docs/DATABASE.md) | ERD 14 entitas & 22 relasi PostgreSQL (3NF), kamus data, indeks, rekonsiliasi kolom, & seed | Database & Backend |
| [docs/API_CONTRACT.md](./docs/API_CONTRACT.md) | Kontrak REST API `/api/v1` (11 modul backend, envelope JSON, error, pagination, webhook) | Frontend & Backend |
| [docs/postman/](./docs/postman/README.md) | Postman Collection siap impor (`Banjarmasin_Green_Market.postman_collection.json`) untuk uji API | Backend & QA |
| [docs/QA_TEST_PLAN.md](./docs/QA_TEST_PLAN.md) | 14 Test Case QA (`TC-01`–`TC-14`), checklist UAT/NFR, Defect Log, & matriks keterlacakan UTS → UAS | QA, PM & Seluruh Tim |
| [docs/RULES.md](./docs/RULES.md) | Matriks RBAC, 5 *state machine*, keamanan/PDP (UU 27/2022, PP 80/2019, Permentan 01/2019), checklist QA | Seluruh Tim |
| [docs/CHANGE_LOG.md](./docs/CHANGE_LOG.md) | Catatan formal Change Request & penyesuaian terhadap baseline UTS untuk Laporan UAS | PM & Seluruh Tim |

---

## Tim Pengembang (Kelompok 5 — TI ULM)

| Nama | NIM | Peran Proyek | Fokus Deliverable |
| --- | --- | --- | --- |
| **Amanda Arva Safaraya** | `2410817220022` | Project Manager | Jadwal, biaya, risiko, Change Log, koordinasi mitra/sponsor, serah terima |
| **Ahmad Alif Pratama Putra** | `2410817310013` | System Analyst & QA | SRS, alur bisnis, arsitektur, min. 10 test case, UAT, panduan pengguna |
| **Nadya Ramadhani** | `2410817120019` | Database Engineer | ERD, skema PostgreSQL (`database/`), akses, backup harian & uji pemulihan |
| **Muhammad Ibnu Sina** | `2410817210024` | Frontend Developer | Wireframe Figma (32 frame), Next.js web app (`frontend/`), integrasi API & peta Leaflet |
| **Achmad Reihan Alfaiz** | `2410817210019` | Backend Developer | Bun + Hono REST API (`backend/`), Bearer Token & RBAC, modul transaksi/chat/notifikasi, payment sandbox |

---

## Baseline Proyek (Acuan UTS → UAS)

- **Durasi Baseline:** 6 bulan atau maksimal 130 hari kerja, dengan jalur kritis CPM selama 100 hari kerja dan cadangan jadwal 30 hari kerja.
- **Anggaran Baseline (RAB):** `Rp199.705.000` (termasuk *contingency* 10% sebesar `Rp18.155.000`).
- **Calon Sponsor dan Pembina:** Dinas Lingkungan Hidup (DLH) Kota Banjarmasin.
- **Pembina Usaha:** Dinas Koperasi dan UMKM Kota Banjarmasin.
- **Cakupan Produk Awal:** Produk olahan sampah organik berupa kompos, pupuk organik cair dan padat, serta maggot sebagai pakan ternak di wilayah Kota Banjarmasin.
- **Pengendalian Perubahan:** Setiap perubahan ruang lingkup, fitur, teknologi, jadwal, dan biaya terhadap baseline UTS didokumentasikan dalam [docs/CHANGE_LOG.md](docs/CHANGE_LOG.md) dengan tetap mempertahankan baseline awal sebagai acuan evaluasi proyek.
