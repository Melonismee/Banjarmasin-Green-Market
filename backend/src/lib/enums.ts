export const KECAMATAN_LIST = [
  'Banjarmasin Barat',
  'Banjarmasin Selatan',
  'Banjarmasin Tengah',
  'Banjarmasin Timur',
  'Banjarmasin Utara',
] as const;

export const USER_ROLES = ['pembeli', 'penjual', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ACCOUNT_STATUSES = ['aktif', 'ditangguhkan'] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const BUSINESS_TYPES = ['bank_sampah', 'ksm', 'umkm'] as const;
export type BusinessType = (typeof BUSINESS_TYPES)[number];

export const SELLER_VERIFICATION_STATUSES = ['menunggu', 'terverifikasi', 'ditolak'] as const;
export type SellerVerificationStatus = (typeof SELLER_VERIFICATION_STATUSES)[number];

export const VERIFICATION_DECISION_STATUSES = ['menunggu', 'disetujui', 'ditolak'] as const;
export type VerificationDecisionStatus = (typeof VERIFICATION_DECISION_STATUSES)[number];

export const PRODUCT_PUBLISH_STATUSES = [
  'draft',
  'menunggu_verifikasi',
  'tayang',
  'ditolak',
  'perlu_perbaikan',
  'nonaktif',
] as const;
export type ProductPublishStatus = (typeof PRODUCT_PUBLISH_STATUSES)[number];

export const ORDER_STATUSES = [
  'diajukan',
  'disepakati',
  'diambil_dikirim',
  'selesai',
  'dibatalkan',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const HANDOVER_METHODS = ['ambil_sendiri', 'dikirim_penjual'] as const;
export type HandoverMethod = (typeof HANDOVER_METHODS)[number];

export const PAYMENT_STATUSES = ['menunggu', 'berhasil', 'gagal', 'kedaluwarsa'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const REPORT_TYPES = [
  'foto_tidak_sesuai',
  'mutu_tidak_sesuai',
  'jumlah_tidak_sesuai',
  'info_menyesatkan',
  'lainnya',
] as const;
export type ReportType = (typeof REPORT_TYPES)[number];

export const REPORT_STATUSES = ['baru', 'diproses', 'selesai', 'ditolak'] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const NOTIFICATION_TYPES = [
  'status_pesanan',
  'pesan_baru',
  'hasil_produk',
  'hasil_verifikasi',
  'laporan_diperbarui',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export type Kecamatan = (typeof KECAMATAN_LIST)[number];
