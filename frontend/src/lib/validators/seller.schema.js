import { z } from 'zod';

export const sellerVerificationSchema = z.object({
  nama_usaha: z
    .string()
    .trim()
    .min(3, 'Nama bank sampah / KSM / UMKM minimal 3 karakter.')
    .max(150, 'Nama usaha maksimal 150 karakter.'),
  jenis_usaha: z.enum(['bank_sampah', 'ksm', 'umkm'], {
    errorMap: () => ({ message: 'Pilih jenis mitra usaha terlebih dahulu.' }),
  }),
  kecamatan: z
    .string()
    .trim()
    .min(1, 'Pilih kecamatan lokasi mitra di Kota Banjarmasin.'),
  alamat: z
    .string()
    .trim()
    .min(8, 'Masukkan alamat lengkap lokasi usaha atau titik pengambilan.'),
  deskripsi_usaha: z.string().trim().max(500, 'Deskripsi maksimal 500 karakter.').optional().or(z.literal('')),
});

export const productFormSchema = z.object({
  nama_produk: z
    .string()
    .trim()
    .min(3, 'Nama produk minimal 3 karakter.')
    .max(150, 'Nama produk maksimal 150 karakter.'),
  id_kategori: z.coerce
    .number({ invalid_type_error: 'Pilih jenis produk terlebih dahulu.' })
    .int()
    .positive('Pilih jenis produk terlebih dahulu.'),
  harga: z.coerce
    .number({ invalid_type_error: 'Masukkan harga dalam angka.' })
    .min(0, 'Harga tidak boleh bernilai negatif.'),
  satuan: z
    .string()
    .trim()
    .min(1, 'Pilih atau isi satuan produk (misalnya kg atau karung).')
    .max(20, 'Satuan maksimal 20 karakter.'),
  stok: z.coerce
    .number({ invalid_type_error: 'Masukkan jumlah stok dalam angka.' })
    .min(0, 'Stok tidak boleh bernilai negatif.'),
  kondisi: z
    .string()
    .trim()
    .min(3, 'Jelaskan kondisi produk secara singkat (minimal 3 karakter).')
    .max(50, 'Kondisi maksimal 50 karakter.'),
  mutu_produk: z
    .string()
    .trim()
    .min(5, 'Jelaskan karakteristik atau informasi mutu produk.'),
  deskripsi: z.string().trim().max(1000, 'Deskripsi maksimal 1000 karakter.').optional().or(z.literal('')),
  kecamatan: z
    .string()
    .trim()
    .min(1, 'Pilih kecamatan lokasi produk.'),
  alamat_pengambilan: z
    .string()
    .trim()
    .min(8, 'Masukkan alamat lengkap lokasi pengambilan produk.'),
  nomor_pendaftaran: z.string().trim().max(100, 'Nomor pendaftaran maksimal 100 karakter.').optional().or(z.literal('')),
});
