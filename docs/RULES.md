# Aturan Pengembangan, Keamanan & Handoff — Banjarmasin Green Market

Dokumen ini merangkum **aturan wajib (non-negotiable rules)** untuk seluruh tim pengembang (khususnya koordinasi **Frontend → Backend → Database → QA**) serta kepatuhan terhadap regulasi Indonesia dan pedoman **UAS Mata Kuliah MPTI ULM**.

---

## 1. Aturan Kolaborasi Frontend ↔ Backend

1. **`API_CONTRACT.md` & `DATABASE.md` adalah Single Source of Truth**:
   - Frontend tidak boleh mengarang nama field JSON di luar `API_CONTRACT.md`.
   - Backend tidak boleh mengubah struktur respons atau nama kolom tanpa memperbarui `API_CONTRACT.md` dan menginformasikan Frontend.
2. **Backend Wajib Mengembalikan Pesan Error dalam Bahasa Indonesia**:
   - Sesuai NFR-01, pesan validasi Zod (`422`) dan pesan error bisnis (`403`/`409`) harus langsung ramah dibaca pengguna awam (contoh: *"Stok produk tidak mencukupi. Tersisa 5 karung."* — bukan *"Insufficient stock"*).
3. **CORS & Autentikasi Token**:
   - Konfigurasikan middleware CORS Hono (`hono/cors`) agar mengizinkan origin Frontend (`http://localhost:3000` saat lokal, dan domain resmi/staging saat deploy) dengan header `Authorization`, `Content-Type`, dan `Accept`.
4. **Otorisasi & Validasi Ganda**:
   - Frontend memvalidasi input untuk UX cepat (Zod), tetapi **Backend WAJIB melakukan validasi penuh ulang** di skema Zod backend dan layer `Service` (termasuk hitung ulang `subtotal` & `total_harga` dari database, cek stok, dan cek kepemilikan data).
5. **Dokumentasi OpenAPI Aktif (NFR-07)**:
   - Backend menyediakan endpoint dokumentasi OpenAPI 3.0 (via `@hono/zod-openapi` + Scalar/Swagger UI) dan mengekspor **Postman Collection** ke `docs/postman/` agar QA dan Frontend mudah memverifikasi setiap endpoint.

---

## 2. Matriks Hak Akses (RBAC — NFR-04)

| Fitur / Endpoint | Guest | Pembeli | Penjual (Menunggu / Ditolak) | Penjual (Terverifikasi) | Admin |
| --- | :---: | :---: | :---: | :---: | :---: |
| Katalog, pencarian, filter, detail produk, panduan | Ya | Ya | Ya | Ya | Ya |
| Login / Register | Ya | - | - | - | - |
| Kelola profil & notifikasi | Tidak | Ya | Ya | Ya | Ya |
| Chat & Ajukan Pesanan sebagai Pembeli | Tidak | Ya | Ya | Ya | Tidak |
| Bayar, Konfirmasi Terima, Beri Ulasan, Lapor Produk | Tidak | Ya (milik sendiri) | Ya (milik sendiri) | Ya (milik sendiri) | Tidak |
| Ajukan / Lihat Status Verifikasi Penjual | Tidak | Ya | Ya | Lihat saja | Tidak |
| Tambah / Edit / Nonaktifkan Produk | Tidak | Tidak | **Ditolak (403)** | Ya (milik sendiri) | Tidak |
| Dashboard Penjual & Pesanan Masuk | Tidak | Tidak | **Ditolak (403)** | Ya (milik sendiri) | Tidak |
| Dashboard Admin, Verifikasi Penjual, Kurasi Produk, Moderasi Laporan | Tidak | Tidak | Tidak | Tidak | Ya |

> **Aturan Akun Ditangguhkan**: Jika `pengguna.status_akun === 'ditangguhkan'`, middleware `active-account.middleware.ts` (`requireActiveAccount`) wajib menolak login dan seluruh request terproteksi dengan status `403`.

---

## 3. Aturan State Machine (Transisi Status yang Sah)

Backend wajib memvalidasi transisi status di layer `Service` dan mengembalikan **`409 Conflict`** jika transisi di luar diagram berikut:

### 3.1 Verifikasi Penjual (`verifikasi_penjual.status` ↔ `profil_penjual.status_verifikasi`)
- Pengajuan baru: `menunggu`
- `menunggu` → `disetujui` (Admin) ⇒ `profil_penjual.status_verifikasi = 'terverifikasi'`
- `menunggu` → `ditolak` (Admin, **wajib catatan**) ⇒ `profil_penjual.status_verifikasi = 'ditolak'`
- Penjual dengan status `ditolak` boleh membuat pengajuan baru (`menunggu`) ⇒ `profil_penjual.status_verifikasi = 'menunggu'`.

### 3.2 Penayangan Produk (`produk.status_tayang`)
- Produk baru diajukan: `menunggu_verifikasi` (atau `draft` jika disimpan sementara)
- `menunggu_verifikasi` → `tayang` (Admin setuju)
- `menunggu_verifikasi` → `perlu_perbaikan` (Admin, **wajib catatan**)
- `menunggu_verifikasi` → `ditolak` (Admin, **wajib catatan**)
- `perlu_perbaikan` / `ditolak` → `menunggu_verifikasi` (Penjual edit & ajukan ulang)
- `tayang` → `nonaktif` (Penjual nonaktifkan, atau Admin moderasi)
- **Larangan**: Produk yang pernah dipesan tidak boleh di-`DELETE` permanen.

### 3.3 Siklus Pesanan (`pesanan.status_pesanan`)
```text
diajukan ──(Penjual sepakati + isi titik temu & jadwal)──► disepakati
   │                                                            │
   ├──(Pembeli/Penjual batal -> kembalikan stok)──► dibatalkan  ├──(Penjual tandai)──► diambil_dikirim
                                                                │                            │
                                                                └──(Batal jika blm lunas)    └──(Pembeli konfirmasi)──► selesai
```
- `selesai` dan `dibatalkan` bersifat **final** (tidak bisa diubah lagi).
- Ulasan (`FR-08`) **hanya** terbuka setelah status mencapai `selesai`.

### 3.4 Pembayaran (`pembayaran.status_pembayaran`)
- Inisiasi: `menunggu`
- Webhook gateway: `menunggu` → `berhasil` | `gagal` | `kedaluwarsa`
- Jika `gagal` atau `kedaluwarsa`, pembeli diizinkan membuat baris `pembayaran` baru untuk `id_pesanan` yang sama.
- Jika sudah ada baris `berhasil` untuk pesanan tersebut, tolak inisiasi pembayaran baru (`409 Conflict`).

### 3.5 Laporan Ketidaksesuaian (`laporan_ketidaksesuaian.status_laporan`)
- Laporan masuk: `baru`
- `baru` → `diproses` (Admin mulai tindak lanjut)
- `baru` / `diproses` → `selesai` atau `ditolak` (Admin mengisi `catatan_admin` & sistem mengisi `selesai_pada = NOW()`).

---

## 4. Aturan Unggah Berkas & Optimasi Gambar (NFR-02 & NFR-04)

| Jenis Berkas | Format Diizinkan | Ukuran Maks Upload | Perlakuan Backend | Akses |
| --- | --- | --- | --- | --- |
| **Foto Produk** | `image/jpeg`, `image/png`, `image/webp` | 5 MB per file (maks. 5 foto/produk) | Validasi MIME asli, resize lebar maks. `1200px`, kompres ke WebP/JPEG kualitas ~80% | Publik (`/storage/products/...`) |
| **Foto Bukti Laporan** | `image/jpeg`, `image/png`, `image/webp` | 5 MB | Resize lebar maks. `1200px`, kompres otomatis | Terbatas (pelapor & admin) |
| **Dokumen Identitas Penjual** | `image/jpeg`, `image/png`, `application/pdf` | 5 MB | Simpan di disk privat (`backend/storage/private/verifications/`) | **HANYA** pemilik & admin (via signed/authenticated endpoint, jangan di folder publik!) |

> **Kepatuhan UU No. 27/2022 (PDP)**: Dokumen identitas mitra adalah data pribadi/sensitif — jangan pernah menaruhnya di URL publik yang bisa ditebak tanpa autentikasi.

---

## 5. Keamanan, Privasi & Kepatuhan Hukum (NFR-04 & NFR-05)

1. **DILARANG KERAS Commit Kredensial**:
   - Jangan pernah menaruh `.env`, password DB, API key Midtrans/Xendit, API key Brevo, atau bearer token di dalam kode, repositori Git, tangkapan layar laporan, maupun slide PPT UAS.
   - Selalu gunakan `.env.example` dengan nilai kosong/placeholder.
2. **Data Uji / Dummy Wajib untuk Demo UAS**:
   - Sesuai panduan UAS MPTI (*"Gunakan data uji/dummy bila sistem melibatkan data pribadi atau data sensitif"*), seluruh akun, nomor telepon, dan dokumen identitas pada demo UAS wajib memakai data fiktif/dummy.
3. **Hashing & Proteksi Pembayaran**:
   - Kata sandi wajib di-hash (bcrypt/Argon2id via `Bun.password.hash()`).
   - Platform **tidak boleh** meminta, mencatat, atau menyimpan nomor kartu kredit/debit/CVV. Semua transaksi diarahkan ke *hosted page* / *snap* Payment Gateway mode sandbox.
4. **Kepatuhan Permentan No. 01/2019 (Risiko R07)**:
   - Kolom `nomor_pendaftaran` pada produk disediakan sebagai field **opsional** beserta teks bantuan *"Bila relevan (untuk produk pupuk organik terdaftar)"* sembari menunggu konfirmasi regulasi skala kecil bersama dinas terkait.
5. **Kepatuhan PP No. 80/2019 (PMSE)**:
   - Setiap halaman produk wajib menampilkan identitas penjual yang jelas, status verifikasi, satuan/harga transparan, dan mekanisme pelaporan ketidaksesuaian.
6. **Validasi Webhook Signature**:
   - Endpoint `POST /api/v1/webhooks/payment` wajib memverifikasi tanda tangan kriptografis (`signature_key`) dari penyedia payment gateway sebelum mengubah status pembayaran.

---

## 6. Alur Git & Aturan Push Progres

Seluruh aturan Git sederhana (`git pull`, centang progres `[x]`, dan langsung `git push` ke `https://github.com/Melonismee/Banjarmasin-Green-Market.git`) dipusatkan di **[CONTRIBUTING.md](../CONTRIBUTING.md)** agar tidak duplikat.

---

## 7. Checklist Handoff ke Backend & Kesiapan QA / UAS

### Checklist untuk Frontend (Muhammad Ibnu Sina) Sebelum Handoff
- [x] Seluruh 16 halaman wireframe terimplementasi responsif (desktop + mobile) dan berbahasa Indonesia.
- [x] Semua payload & struktur data di `frontend/src/services/*.service.js` dan validator Zod sesuai 100% dengan `docs/API_CONTRACT.md`.
- [x] Seluruh pemanggilan API melewati `frontend/src/services/*.service.js` dengan mode `NEXT_PUBLIC_USE_MOCK_API`.
- [x] Peta Leaflet + OpenStreetMap tampil dengan atribusi OSM dan bekerja baik untuk tampilan titik temu maupun pemilihan koordinat penjual.

### Checklist untuk Backend (Achmad Reihan Alfaiz) & Database (Nadya Ramadhani)
- [ ] 14 tabel PostgreSQL termigrasi beserta constraint `CHECK`, `UNIQUE`, `FK`, dan indeks (`docs/DATABASE.md`).
- [ ] `seed_dummy.sql` (atau runner `bun run db:seed`) berjalan mulus dan mengisi seluruh data uji.
- [ ] Seluruh endpoint prioritas **Must** (`FR-01` s.d. `FR-06`, `FR-08`, `FR-10`) lulus uji Postman & terhubung dengan Frontend (`NEXT_PUBLIC_USE_MOCK_API=false`).
- [ ] Endpoint prioritas **Should** (`FR-07` payment sandbox, `FR-09` dashboard penjual, `FR-11` notifikasi, `FR-12` laporan) lulus uji integrasi.
- [ ] Skrip backup harian (`pg_dump` + media) dan hasil uji pemulihan (*restore test*) terdokumentasi.

### Checklist QA & Kelengkapan UAS (Ahmad Alif Pratama Putra & Amanda Arva Safaraya)
- [ ] Minimal **10 test case** terdokumentasi (disarankan 14 test case TC-01 s.d. TC-14 dari `PRD.md`) lengkap dengan ID, input, expected, actual, status lulus/gagal, dan bukti screenshot.
- [ ] Defect/bug log dicatat beserta prioritas, penanggung jawab, perbaikan, dan hasil re-test.
- [ ] Uji UAT / validasi pengguna dilakukan dan keterbatasan pengujian dinyatakan secara jujur (tidak mengklaim bebas bug/siap produksi tanpa bukti).
- [ ] Semua perubahan dari baseline UTS dicatat di **Change Log / Change Request** untuk Laporan Akhir UAS.
