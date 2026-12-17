#!/usr/bin/env bash
# ==============================================================================
# Banjarmasin Green Market — Skrip Backup Harian PostgreSQL & Media (NFR-03)
# ==============================================================================
# Jalankan lewat cron job harian di VPS Ubuntu 24.04 LTS, misal jam 02.00 WITA:
#   0 2 * * * /opt/bgm/database/backup/backup_daily.sh >> /var/log/bgm-backup.log 2>&1
#
# Wajib set variabel lingkungan sebelum menjalankan (jangan hardcode password!):
#   PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE, MEDIA_DIR, BACKUP_DIR, CLOUD_REMOTE
# ==============================================================================

set -euo pipefail

TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
PGDATABASE="${PGDATABASE:-banjarmasin_green_market}"
PGUSER="${PGUSER:-postgres}"
PGHOST="${PGHOST:-127.0.0.1}"
PGPORT="${PGPORT:-5432}"

BACKUP_DIR="${BACKUP_DIR:-/var/backups/bgm}"
MEDIA_DIR="${MEDIA_DIR:-/var/www/bgm/backend/storage/app}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

mkdir -p "${BACKUP_DIR}/db" "${BACKUP_DIR}/media"

DUMP_FILE="${BACKUP_DIR}/db/${PGDATABASE}_${TIMESTAMP}.sql.gz"

echo "[$(date -Iseconds)] Memulai backup database ${PGDATABASE}..."
pg_dump -h "${PGHOST}" -p "${PGPORT}" -U "${PGUSER}" -d "${PGDATABASE}" --no-owner --no-privileges \
  | gzip -9 > "${DUMP_FILE}"

echo "[$(date -Iseconds)] Backup DB selesai: ${DUMP_FILE}"

if [ -d "${MEDIA_DIR}" ]; then
  echo "[$(date -Iseconds)] Menyinkronkan berkas media..."
  rsync -a --delete "${MEDIA_DIR}/" "${BACKUP_DIR}/media/"
fi

# Opsional: sinkronisasi ke Cloud Storage (200 GB) jika rclone terkonfigurasi
if [ -n "${CLOUD_REMOTE:-}" ] && command -v rclone >/dev/null 2>&1; then
  echo "[$(date -Iseconds)] Mengunggah salinan ke Cloud Storage (${CLOUD_REMOTE})..."
  rclone sync "${BACKUP_DIR}" "${CLOUD_REMOTE}" --transfers 4
fi

# Hapus arsip DB yang lebih tua dari RETENTION_DAYS
find "${BACKUP_DIR}/db" -type f -name "*.sql.gz" -mtime +"${RETENTION_DAYS}" -delete

echo "[$(date -Iseconds)] Backup harian selesai dengan sukses."
