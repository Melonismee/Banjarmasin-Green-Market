export const KECAMATAN_BANJARMASIN = [
  'Banjarmasin Barat',
  'Banjarmasin Selatan',
  'Banjarmasin Tengah',
  'Banjarmasin Timur',
  'Banjarmasin Utara',
];

export const DEFAULT_MAP_CENTER = {
  lat: Number(process.env.NEXT_PUBLIC_DEFAULT_MAP_LAT) || -3.3194,
  lng: Number(process.env.NEXT_PUBLIC_DEFAULT_MAP_LNG) || 114.5908,
  zoom: Number(process.env.NEXT_PUBLIC_DEFAULT_MAP_ZOOM) || 13,
};

export const JENIS_USAHA_OPTIONS = [
  { value: 'bank_sampah', label: 'Bank Sampah' },
  { value: 'ksm', label: 'Kelompok Swadaya Masyarakat (KSM)' },
  { value: 'umkm', label: 'UMKM Pengolah' },
];

export const SATUAN_PRODUK_OPTIONS = [
  'kg',
  'karung',
  'liter',
  'botol',
  'paket',
  'sak',
];

export const METODE_SERAH_OPTIONS = [
  { value: 'ambil_sendiri', label: 'Ambil langsung di titik temu' },
  { value: 'dikirim_penjual', label: 'Diantar oleh penjual' },
];

export const JENIS_MASALAH_LAPORAN = [
  { value: 'foto_tidak_sesuai', label: 'Foto produk tidak sesuai barang asli' },
  { value: 'mutu_tidak_sesuai', label: 'Mutu atau kondisi tidak sesuai deskripsi' },
  { value: 'jumlah_tidak_sesuai', label: 'Jumlah atau takaran kurang dari pesanan' },
  { value: 'info_menyesatkan', label: 'Informasi produk tidak jelas atau keliru' },
  { value: 'lainnya', label: 'Masalah lainnya' },
];

export const STATUS_VERIFIKASI_META = {
  belum_diajukan: { label: 'Belum diajukan', tone: 'neutral' },
  menunggu: { label: 'Menunggu pemeriksaan', tone: 'warning' },
  disetujui: { label: 'Disetujui', tone: 'success' },
  terverifikasi: { label: 'Terverifikasi', tone: 'success' },
  ditolak: { label: 'Ditolak', tone: 'danger' },
};

export const STATUS_TAYANG_META = {
  draft: { label: 'Draf', tone: 'neutral' },
  menunggu_verifikasi: { label: 'Menunggu pemeriksaan', tone: 'warning' },
  tayang: { label: 'Tayang', tone: 'success' },
  perlu_perbaikan: { label: 'Perlu perbaikan', tone: 'warning' },
  ditolak: { label: 'Ditolak', tone: 'danger' },
  nonaktif: { label: 'Nonaktif', tone: 'neutral' },
};

export const STATUS_PESANAN_META = {
  diajukan: { label: 'Diajukan', tone: 'warning' },
  disepakati: { label: 'Disepakati', tone: 'info' },
  diambil_dikirim: { label: 'Diambil / Dikirim', tone: 'info' },
  selesai: { label: 'Selesai', tone: 'success' },
  dibatalkan: { label: 'Dibatalkan', tone: 'danger' },
};

export const STATUS_PEMBAYARAN_META = {
  belum_dibayar: { label: 'Belum dibayar', tone: 'neutral' },
  menunggu: { label: 'Menunggu pembayaran', tone: 'warning' },
  berhasil: { label: 'Pembayaran berhasil', tone: 'success' },
  gagal: { label: 'Pembayaran gagal', tone: 'danger' },
  kedaluwarsa: { label: 'Kedaluwarsa', tone: 'danger' },
};

export const STATUS_LAPORAN_META = {
  baru: { label: 'Baru', tone: 'warning' },
  diproses: { label: 'Ditindaklanjuti', tone: 'info' },
  selesai: { label: 'Selesai', tone: 'success' },
  ditolak: { label: 'Ditolak', tone: 'danger' },
};

export function getStatusMeta(map, key) {
  return map[key] || { label: key || '-', tone: 'neutral' };
}
