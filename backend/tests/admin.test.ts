import { describe, expect, it } from 'bun:test';
import { createApp } from '../src/app';
import { generateAccessToken } from '../src/lib/token';
import { createAuthMiddleware } from '../src/middleware/auth.middleware';
import {
  createAdminService,
  type AdminProductItemDto,
  type AdminRepository,
  type AdminVerificationItemDto,
} from '../src/services/admin.service';
import type { AuthUser } from '../src/types/hono';

function createAdminHarness() {
  const users = new Map<number, AuthUser>();
  const tokens = new Map<string, { tokenId: number; userId: number }>();
  const notifications: Array<{ id_pengguna: number; jenis: string; judul: string; isi: string }> = [];

  const seedUser = (user: AuthUser) => {
    users.set(user.id_pengguna, user);
    const tok = generateAccessToken();
    tokens.set(tok.tokenHash, { tokenId: tokens.size + 1, userId: user.id_pengguna });
    return tok.plainToken;
  };

  const adminToken = seedUser({
    id_pengguna: 1,
    nama: 'Admin BGM',
    email: 'admin@demo.bgm.id',
    no_telepon: '081100000001',
    kecamatan: 'Banjarmasin Tengah',
    peran: 'admin',
    status_akun: 'aktif',
    profil_penjual: null,
  });

  const buyerToken = seedUser({
    id_pengguna: 5,
    nama: 'Budi Pembeli',
    email: 'pembeli1@demo.bgm.id',
    no_telepon: '081100000005',
    kecamatan: 'Banjarmasin Timur',
    peran: 'pembeli',
    status_akun: 'aktif',
    profil_penjual: null,
  });

  const verifications: AdminVerificationItemDto[] = [
    {
      id_verifikasi: 3,
      id_penjual: 3,
      id_admin: null,
      dokumen_identitas: 'verifications/dummy-basirih.pdf',
      status: 'menunggu',
      catatan: null,
      diajukan_pada: '2026-12-19T08:00:00.000Z',
      diputuskan_pada: null,
      pemilik: {
        id_pengguna: 4,
        nama: 'Norhayati',
        email: 'basirih@demo.bgm.id',
        no_telepon: '081100000004',
      },
      profil_penjual: {
        id_penjual: 3,
        id_pengguna: 4,
        nama_usaha: 'UMKM Maggot Berkah Basirih',
        jenis_usaha: 'umkm',
        deskripsi_usaha: 'Budidaya maggot BSF',
        alamat: 'Jl. Basirih Selatan No. 8',
        kecamatan: 'Banjarmasin Selatan',
        latitude: -3.3562,
        longitude: 114.5855,
        status_verifikasi: 'menunggu',
      },
    },
  ];

  const products: AdminProductItemDto[] = [
    {
      id_produk: 7,
      id_penjual: 1,
      id_kategori: 1,
      nama_produk: 'Kompos Daun Kering 5 kg',
      deskripsi: 'Kompos daun matang.',
      harga: 15000,
      satuan: 'karung',
      stok: 12,
      kondisi: 'Kering remah',
      mutu_produk: 'Fermentasi 45 hari',
      nomor_pendaftaran: null,
      kecamatan: 'Banjarmasin Barat',
      alamat_pengambilan: 'Jl. Teluk Tiram Darat No. 12',
      status_tayang: 'menunggu_verifikasi',
      catatan_verifikasi: null,
      dibuat_pada: '2026-12-18T10:00:00.000Z',
      kategori: { id_kategori: 1, nama_kategori: 'Kompos' },
      penjual: {
        id_penjual: 1,
        nama_usaha: 'Bank Sampah IKM Bahagia',
        jenis_usaha: 'bank_sampah',
        kecamatan: 'Banjarmasin Barat',
        status_verifikasi: 'terverifikasi',
      },
      foto_utama: 'http://localhost:8000/storage/products/kompos.webp',
    },
  ];

  const repo: AdminRepository = {
    async getDashboardData(query) {
      const pendingV = verifications.filter((v) => v.status === 'menunggu');
      const pendingP = products.filter((p) => p.status_tayang === 'menunggu_verifikasi');
      return {
        antrean: {
          verifikasi_penjual: {
            jumlah: pendingV.length,
            terlama: pendingV[0]
              ? {
                  id_verifikasi: pendingV[0].id_verifikasi,
                  nama_mitra: pendingV[0].profil_penjual?.nama_usaha ?? '',
                  diajukan_pada: pendingV[0].diajukan_pada,
                }
              : null,
          },
          pemeriksaan_produk: {
            jumlah: pendingP.length,
            terlama: pendingP[0]
              ? {
                  id_produk: pendingP[0].id_produk,
                  nama_produk: pendingP[0].nama_produk,
                  dibuat_pada: pendingP[0].dibuat_pada,
                }
              : null,
          },
          laporan_pembeli: { jumlah: 1, terlama: { id_laporan: 1, kode_laporan: 'LAP-0001', dibuat_pada: '2026-12-18T00:00:00.000Z' } },
        },
        statistik: {
          periode: query.periode,
          mitra_terverifikasi: 2,
          produk_tayang: products.filter((p) => p.status_tayang === 'tayang').length,
          transaksi_selesai: 1,
          nilai_transaksi_selesai: 125000,
        },
      };
    },
    async listVerifications(query) {
      return verifications.filter((v) => {
        if (query.status !== 'semua' && v.status !== query.status) return false;
        if (query.q) {
          const kw = query.q.toLowerCase();
          return (
            (v.profil_penjual?.nama_usaha ?? '').toLowerCase().includes(kw) ||
            (v.pemilik?.nama ?? '').toLowerCase().includes(kw)
          );
        }
        return true;
      });
    },
    async findVerificationForDecision(idVerifikasi) {
      const v = verifications.find((item) => item.id_verifikasi === idVerifikasi);
      if (!v || !v.profil_penjual || !v.pemilik) return null;
      return {
        id_verifikasi: v.id_verifikasi,
        id_penjual: v.id_penjual,
        status: v.status,
        owner_id_pengguna: v.pemilik.id_pengguna,
        nama_usaha: v.profil_penjual.nama_usaha,
      };
    },
    async decideVerificationTransaction({
      idVerifikasi,
      ownerIdPengguna,
      namaUsaha,
      idAdmin,
      keputusan,
      catatan,
    }) {
      const v = verifications.find((item) => item.id_verifikasi === idVerifikasi)!;
      v.status = keputusan;
      v.id_admin = idAdmin;
      v.catatan = catatan;
      v.diputuskan_pada = new Date().toISOString();
      if (v.profil_penjual) {
        v.profil_penjual.status_verifikasi = keputusan === 'disetujui' ? 'terverifikasi' : 'ditolak';
      }
      notifications.push({
        id_pengguna: ownerIdPengguna,
        jenis: 'hasil_verifikasi',
        judul: keputusan === 'disetujui' ? 'Terverifikasi' : 'Ditolak',
        isi: namaUsaha,
      });
      return {
        id_verifikasi: v.id_verifikasi,
        id_penjual: v.id_penjual,
        id_admin: v.id_admin,
        dokumen_identitas: v.dokumen_identitas,
        status: v.status,
        catatan: v.catatan,
        diajukan_pada: v.diajukan_pada,
        diputuskan_pada: v.diputuskan_pada,
      };
    },
    async listProducts(query) {
      return products.filter((p) => {
        if (query.status !== 'semua' && p.status_tayang !== query.status) return false;
        if (query.q) {
          return p.nama_produk.toLowerCase().includes(query.q.toLowerCase());
        }
        return true;
      });
    },
    async findProductForModeration(idProduk) {
      const p = products.find((item) => item.id_produk === idProduk);
      if (!p) return null;
      return {
        id_produk: p.id_produk,
        id_penjual: p.id_penjual,
        nama_produk: p.nama_produk,
        owner_id_pengguna: 2,
      };
    },
    async moderateProductTransaction({
      idProduk,
      ownerIdPengguna,
      namaProduk,
      keputusan,
      catatanVerifikasi,
    }) {
      const p = products.find((item) => item.id_produk === idProduk)!;
      p.status_tayang = keputusan;
      p.catatan_verifikasi = catatanVerifikasi;
      notifications.push({
        id_pengguna: ownerIdPengguna,
        jenis: 'hasil_produk',
        judul: keputusan,
        isi: namaProduk,
      });
      return {
        id_produk: p.id_produk,
        id_penjual: p.id_penjual,
        nama_produk: p.nama_produk,
        status_tayang: p.status_tayang,
        catatan_verifikasi: p.catatan_verifikasi,
      };
    },
  };

  const service = createAdminService(repo);
  const authMiddleware = createAuthMiddleware(async (hash) => {
    const entry = tokens.get(hash);
    if (!entry) return null;
    const user = users.get(entry.userId);
    if (!user) return null;
    return { tokenId: entry.tokenId, expiresAt: new Date(Date.now() + 60_000), user };
  });

  const app = createApp({ admin: { service, authMiddleware } });

  return { app, adminToken, buyerToken, verifications, products, notifications };
}

describe('Modul 10a — Admin Verifikasi, Kurasi Produk & Dasbor (FR-02, FR-10)', () => {
  it('RBAC: guest 401 dan pembeli 403 pada seluruh endpoint /admin/*', async () => {
    const { app, buyerToken } = createAdminHarness();

    expect((await app.request('/api/v1/admin/dashboard')).status).toBe(401);
    expect(
      (
        await app.request('/api/v1/admin/dashboard', {
          headers: { Authorization: `Bearer ${buyerToken}` },
        })
      ).status
    ).toBe(403);
    expect(
      (
        await app.request('/api/v1/admin/verifications', {
          headers: { Authorization: `Bearer ${buyerToken}` },
        })
      ).status
    ).toBe(403);
    expect(
      (
        await app.request('/api/v1/admin/products', {
          headers: { Authorization: `Bearer ${buyerToken}` },
        })
      ).status
    ).toBe(403);
  });

  it('dashboard, antrean verifikasi, tolak wajib catatan, setujui sinkron profil_penjual & cegah 409 ganda', async () => {
    const { app, adminToken, verifications, notifications } = createAdminHarness();

    const dashRes = await app.request('/api/v1/admin/dashboard', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(dashRes.status).toBe(200);
    const dashJson = (await dashRes.json()) as {
      data: {
        antrean: { verifikasi_penjual: { jumlah: number }; pemeriksaan_produk: { jumlah: number } };
        statistik: { transaksi_selesai: number };
      };
    };
    expect(dashJson.data.antrean.verifikasi_penjual.jumlah).toBe(1);
    expect(dashJson.data.antrean.pemeriksaan_produk.jumlah).toBe(1);
    expect(dashJson.data.statistik.transaksi_selesai).toBe(1);

    const listRes = await app.request('/api/v1/admin/verifications?status=menunggu&q=maggot', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as { data: unknown[] };
    expect(listJson.data).toHaveLength(1);

    // Tolak tanpa catatan -> 422
    const rejectNoNote = await app.request('/api/v1/admin/verifications/3', {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ keputusan: 'ditolak', catatan: '   ' }),
    });
    expect(rejectNoNote.status).toBe(422);

    // Setujui -> 200, sinkron status_verifikasi = terverifikasi & kirim notifikasi
    const approveRes = await app.request('/api/v1/admin/verifications/3', {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ keputusan: 'disetujui', catatan: 'Dokumen valid.' }),
    });
    expect(approveRes.status).toBe(200);
    expect(verifications[0]!.profil_penjual?.status_verifikasi).toBe('terverifikasi');
    expect(notifications.some((n) => n.jenis === 'hasil_verifikasi' && n.id_pengguna === 4)).toBe(true);

    // Keputusan ulang -> 409 Conflict
    const secondDecision = await app.request('/api/v1/admin/verifications/3', {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ keputusan: 'ditolak', catatan: 'Ubah pikiran.' }),
    });
    expect(secondDecision.status).toBe(409);
  });

  it('kurasi produk: perlu_perbaikan wajib catatan, tayang berhasil & memicu notifikasi', async () => {
    const { app, adminToken, products, notifications } = createAdminHarness();

    const listRes = await app.request('/api/v1/admin/products?status=menunggu_verifikasi', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as { data: unknown[] };
    expect(listJson.data).toHaveLength(1);

    // perlu_perbaikan tanpa catatan -> 422
    const badMod = await app.request('/api/v1/admin/products/7/moderate', {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ keputusan: 'perlu_perbaikan', catatan_verifikasi: '' }),
    });
    expect(badMod.status).toBe(422);

    // tayang -> 200 & kirim notifikasi
    const okMod = await app.request('/api/v1/admin/products/7/moderate', {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ keputusan: 'tayang', catatan_verifikasi: 'Foto jelas.' }),
    });
    expect(okMod.status).toBe(200);
    expect(products[0]!.status_tayang).toBe('tayang');
    expect(notifications.some((n) => n.jenis === 'hasil_produk' && n.id_pengguna === 2)).toBe(true);
  });
});
