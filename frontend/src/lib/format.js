const rupiahFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 2,
});

export function formatRupiah(value) {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return 'Rp 0';
  return rupiahFormatter.format(num).replace(/\u00a0/g, ' ');
}

export function formatAngka(value) {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return '0';
  return numberFormatter.format(num);
}

export function formatTanggalWITA(isoString, { includeTime = false } = {}) {
  if (!isoString) return '-';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '-';

  const options = {
    timeZone: 'Asia/Makassar',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  };

  if (includeTime) {
    options.hour = '2-digit';
    options.minute = '2-digit';
  }

  const formatted = new Intl.DateTimeFormat('id-ID', options).format(date);
  return includeTime ? `${formatted} WITA` : formatted;
}

export function resolveMediaUrl(path) {
  if (!path) return '/images/placeholder-product.svg';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('/') || path.startsWith('data:')) {
    return path;
  }
  const base = (process.env.NEXT_PUBLIC_STORAGE_BASE_URL || 'http://localhost:8000/storage').replace(/\/$/, '');
  return `${base}/${path.replace(/^\//, '')}`;
}
