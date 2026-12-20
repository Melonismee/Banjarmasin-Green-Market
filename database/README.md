# Database — Banjarmasin Green Market (PostgreSQL 16)

Folder ini merupakan wilayah kerja **Database Engineer (`Nadya Ramadhani`)** dan menjadi acuan langsung untuk skema Drizzle ORM oleh **Backend Developer (`Achmad Reihan Alfaiz`)**.

## Isi Folder
- **[schema.sql](./schema.sql)** — DDL lengkap PostgreSQL 16 untuk **14 entitas (3NF)**, constraint `PK`/`FK`/`UNIQUE`/`CHECK`, partial unique index foto utama, dan **14 indeks performa** sesuai [docs/DATABASE.md](../docs/DATABASE.md).
- **[seed_dummy.sql](./seed_dummy.sql)** — Data dummy fiktif wilayah **Kota Banjarmasin** (4 kategori, 1 admin, 3 penjual termasuk Bank Sampah IKM Bahagia & KSM Hijau Sungai Andai, 2 pembeli, 8 produk lintas status, chat, pesanan selesai & diajukan, pembayaran sandbox, ulasan, laporan, dan notifikasi).
- **[backup/backup_daily.sh](./backup/backup_daily.sh)** — Skrip cron job backup harian (`pg_dump` terkompresi + `rsync` media + opsional `rclone` ke Cloud Storage 200 GB).

## Cara Menjalankan di Lokal (PostgreSQL 16)

```bash
# 1. Buat database kosong
createdb -U postgres banjarmasin_green_market

# 2. Terapkan skema 14 tabel & indeks
psql -U postgres -d banjarmasin_green_market -f database/schema.sql

# 3. Masukkan data dummy untuk pengembangan & demo UAS
psql -U postgres -d banjarmasin_green_market -f database/seed_dummy.sql
```

### Uji Pemulihan (*Restore Test* — Bukti NFR-03 untuk UAS)
```bash
createdb -U postgres banjarmasin_green_market_test
gunzip -c /var/backups/bgm/db/banjarmasin_green_market_YYYYMMDD_HHMMSS.sql.gz | psql -U postgres -d banjarmasin_green_market_test
psql -U postgres -d banjarmasin_green_market_test -c "\dt"
```

> **Catatan Keamanan UAS**: Seluruh akun di `seed_dummy.sql` memakai data fiktif dengan kata sandi uji lokal `password` (bcrypt). Jangan pernah memakai akun/hash demo ini di server produksi publik.
