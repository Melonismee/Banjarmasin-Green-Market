# Change Log & Change Request — Banjarmasin Green Market

Dokumen ini mencatat seluruh perubahan ruang lingkup, fitur, teknologi, jadwal, atau desain terhadap **Baseline Proposal UTS** (`Rp200.035.000`, 130 hari kerja, 13 FR, 8 NFR) sebagaimana diwajibkan oleh ketentuan **UAS MPTI (Bab B & Bab C.1)**.

> **Aturan UAS**: Jangan pernah menghapus baseline rencana UTS. Setiap penyesuaian selama implementasi harus dicatat di tabel ini lengkap dengan alasan, analisis dampak, keputusan, dan pembaruan baseline.

---

## Daftar Change Request & Penyesuaian

| ID | Tanggal | Pengaju | Uraian Perubahan | Alasan | Analisis Dampak (Scope / Jadwal / Biaya / Risiko) | Keputusan | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **CR-01** | Proposal UTS | Perwakilan Mitra Penjual | Penambahan fitur ekspor laporan penjualan ke format Excel | Mitra ingin mengunduh laporan penjualan untuk evaluasi mandiri | Scope +1 fitur; Jadwal +5 hari kerja (CPM 100→105 hari, cadangan 30→25 hari); SDM +9 hari-orang; Biaya +Rp5.885.000 (menjadi Rp205.920.000) | **Ditunda** ke pengembangan fase berikutnya (anggaran & scope awal tetap) | Ditunda |
| **CR-02** | Tahap Desain (Makalah 2 → Makalah Desain) | Tim Pengembang (FE & BE) | Mekanisme chat (`FR-05`) menggunakan REST API + *short polling* 3–5 detik alih-alih WebSocket dedicated server | Selaras dengan arsitektur *Layered Modular Monolith* pada 1 VPS (Gambar 2.4), hemat sumber daya server, lebih mudah diuji di Postman & demo UAS | Scope fungsional FR-05 tetap terpenuhi; Jadwal lebih aman; Biaya Rp0; Risiko konfigurasi server berkurang | **Disetujui** *(WebSocket native Bun dicadangkan sebagai opsi upgrade setelah `CR-05`)* | Diterapkan |
| **CR-03** | Persiapan Implementasi | Tim Pengembang (DB, FE, BE) | Penyelarasan skema DB dengan wireframe & Risiko R07: konfirmasi kolom `kecamatan` opsional (`pengguna`), `jenis_usaha`/`kecamatan`/`latitude`/`longitude` (`profil_penjual`), `nomor_pendaftaran` opsional (`produk`), serta `titik_temu` & `jadwal_pengambilan` (`pesanan`) | Menutup perbedaan minor antara Gambar ERD, Kamus Data, dan 32 frame Wireframe Figma agar integrasi peta Leaflet, Profil Saya, & transaksi berjalan utuh | Scope tetap (14 tabel 3NF tetap utuh); Jadwal 0 hari tambahan; Biaya Rp0; Mengurangi risiko rework FE–BE | **Disetujui** | Diterapkan |
| **CR-04** | Persiapan Demo UAS | Tim Pengembang (PM, FE, BE) | Demonstrasi prototipe UAS dilakukan pada lingkungan lokal/staging menggunakan data dummy, dengan prioritas penuh pada Tier 1 (8 fitur `Must` + `FR-13`) dan Tier 2 (`Should`) bertahap | Mengikuti aturan UAS MPTI Bab B (prototipe tidak harus di server produksi publik & wajib memakai data dummy untuk data sensitif) | Baseline produksi UTS tetap dipertahankan sebagai acuan evaluasi; tidak menambah biaya tunai | **Disetujui** | Aktif |
| **CR-05** | 2026-12-20 | Tim Pengembang (BE) | Pergantian *tech stack* Backend dari **Laravel 11/12 (PHP + Sanctum + Eloquent)** menjadi **Bun (v1.x) + TypeScript + Hono (`@hono/zod-openapi`) + Zod + Drizzle ORM (`postgres.js`)** dengan autentikasi *opaque bearer token* (`personal_access_tokens`) dan optimasi gambar `sharp` | Folder `backend/` belum berisi kode; ekosistem TypeScript/JavaScript & Zod seragam dengan Frontend; performa & efisiensi RAM tinggi untuk 1 VPS; `bun test` & `Bun.password` bawaan mempercepat pengembangan tanpa mengubah kontrak `/api/v1` maupun skema 14 tabel PostgreSQL 16 | Scope fungsional tetap (FR-01..FR-13 tidak berubah); Jadwal lebih efisien (tidak ada rework FE/DB); Biaya Rp0 (open-source); Risiko rendah karena kontrak JSON & DB 100% dipertahankan | **Disetujui** | Diterapkan |
| **CR-06** | 2026-12-30 | Tim Pengembang (BE & FE) | Integrasi **Midtrans Snap Sandbox** + **Core Status API** (`POST /orders/{id}/payments/sync`) + verifikasi **SHA-512 webhook** pada Modul 7 (`FR-07`) dengan fallback otomatis ke mode sandbox lokal bila `PAYMENT_GATEWAY_SERVER_KEY` kosong | Membuat simulasi pembayaran menyerupai alur nyata dengan bukti verifikasi transaksi langsung dari Midtrans (bisa diverifikasi di `localhost` tanpa wajib *tunnel*/ngrok) tanpa mengubah skema 15 tabel PostgreSQL | Scope fungsional FR-07 meningkat kualitas verifikasinya; Biaya Rp0 (Midtrans Sandbox gratis); Risiko rendah karena kompatibel penuh dengan mode mock & webhook internal | **Disetujui** | Diterapkan |

---

## Template Tambahan (Salin Jika Ada Perubahan Baru Selama Pengerjaan)

```markdown
| **CR-05** | YYYY-MM-DD | [Nama/Peran] | [Uraian perubahan] | [Alasan] | [Dampak Scope/Jadwal/Biaya/Risiko] | [Disetujui/Ditunda/Ditolak] | [Status] |
```
