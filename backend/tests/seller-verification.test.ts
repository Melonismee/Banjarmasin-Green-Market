import { afterAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/app';
import { MAX_UPLOAD_BYTES } from '../src/lib/storage';
import { createAuthMiddleware } from '../src/middleware/auth.middleware';
import {
  createSellerVerificationService,
  type SellerProfileDto,
  type SellerVerificationRepository,
  type VerificationFileStorage,
  type VerificationRecordDto,
} from '../src/services/seller-verification.service';
import type { AuthUser } from '../src/types/hono';
import { generateAccessToken } from '../src/lib/token';

const tempDirs: string[] = [];

afterAll(async () => {
  await Promise.all(tempDirs.map((dir) => rm(dir, { recursive: true, force: true })));
});

async function createVerificationHarness(opts?: { failNextTransaction?: boolean }) {
  const tempRoot = await mkdtemp(join(tmpdir(), 'bgm-verif-test-'));
  tempDirs.push(tempRoot);

  let nextSellerId = 1;
  let nextVerifId = 1;
  let failTx = opts?.failNextTransaction ?? false;

  const users = new Map<number, AuthUser>();
  const sellers = new Map<number, SellerProfileDto>();
  const verifications = new Map<number, VerificationRecordDto>();
  const tokens = new Map<string, { tokenId: number; userId: number }>();
  const savedFiles: string[] = [];
  const removedFiles: string[] = [];

  const seedUser = (user: AuthUser) => {
    users.set(user.id_pengguna, user);
    const tok = generateAccessToken();
    tokens.set(tok.tokenHash, { tokenId: tokens.size + 1, userId: user.id_pengguna });
    return tok.plainToken;
  };

  const buyerToken = seedUser({
    id_pengguna: 10,
    nama: 'Budi Pembeli',
    email: 'pembeli1@demo.bgm.id',
    no_telepon: '081100000005',
    kecamatan: 'Banjarmasin Timur',
    peran: 'pembeli',
    status_akun: 'aktif',
    profil_penjual: null,
  });

  const otherBuyerToken = seedUser({
    id_pengguna: 11,
    nama: 'Dewi Pembeli',
    email: 'pembeli2@demo.bgm.id',
    no_telepon: '081100000006',
    kecamatan: 'Banjarmasin Tengah',
    peran: 'pembeli',
    status_akun: 'aktif',
    profil_penjual: null,
  });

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

  const repo: SellerVerificationRepository = {
    async findSellerProfileByUserId(idPengguna) {
      for (const s of sellers.values()) {
        if (s.id_pengguna === idPengguna) return s;
      }
      return null;
    },
    async listVerificationsBySellerId(idPenjual) {
      return [...verifications.values()]
        .filter((v) => v.id_penjual === idPenjual)
        .sort(
          (a, b) =>
            new Date(b.diajukan_pada).getTime() - new Date(a.diajukan_pada).getTime() ||
            b.id_verifikasi - a.id_verifikasi
        );
    },
    async submitVerificationTransaction({
      idPengguna,
      existingSellerId,
      promoteRoleToSeller,
      input,
      dokumenIdentitasPath,
    }) {
      if (failTx) {
        failTx = false;
        throw new Error('Simulated DB error');
      }

      let seller: SellerProfileDto;
      if (existingSellerId === null) {
        const id = nextSellerId++;
        seller = {
          id_penjual: id,
          id_pengguna: idPengguna,
          nama_usaha: input.nama_usaha,
          jenis_usaha: input.jenis_usaha,
          deskripsi_usaha: input.deskripsi_usaha,
          alamat: input.alamat,
          kecamatan: input.kecamatan,
          latitude: input.latitude,
          longitude: input.longitude,
          status_verifikasi: 'menunggu',
        };
        sellers.set(id, seller);
      } else {
        const prev = sellers.get(existingSellerId)!;
        seller = {
          ...prev,
          nama_usaha: input.nama_usaha,
          jenis_usaha: input.jenis_usaha,
          deskripsi_usaha: input.deskripsi_usaha,
          alamat: input.alamat,
          kecamatan: input.kecamatan,
          latitude: input.latitude,
          longitude: input.longitude,
          status_verifikasi: 'menunggu',
        };
        sellers.set(existingSellerId, seller);
      }

      const currentUser = users.get(idPengguna)!;
      const updatedUser: AuthUser = {
        ...currentUser,
        peran: promoteRoleToSeller ? 'penjual' : currentUser.peran,
        profil_penjual: {
          id_penjual: seller.id_penjual,
          nama_usaha: seller.nama_usaha,
          jenis_usaha: seller.jenis_usaha,
          kecamatan: seller.kecamatan,
          alamat: seller.alamat,
          latitude: seller.latitude,
          longitude: seller.longitude,
          status_verifikasi: seller.status_verifikasi,
        },
      };
      users.set(idPengguna, updatedUser);

      const verifId = nextVerifId++;
      const verif: VerificationRecordDto = {
        id_verifikasi: verifId,
        id_penjual: seller.id_penjual,
        id_admin: null,
        dokumen_identitas: dokumenIdentitasPath,
        status: 'menunggu',
        catatan: null,
        diajukan_pada: new Date().toISOString(),
        diputuskan_pada: null,
      };
      verifications.set(verifId, verif);

      return {
        user: { ...updatedUser, dibuat_pada: new Date().toISOString() },
        profil_penjual: seller,
        verifikasi: verif,
      };
    },
    async findVerificationDocumentById(idVerifikasi) {
      const v = verifications.get(idVerifikasi);
      if (!v) return null;
      const s = sellers.get(v.id_penjual);
      if (!s) return null;
      return {
        id_verifikasi: v.id_verifikasi,
        id_penjual: v.id_penjual,
        owner_id_pengguna: s.id_pengguna,
        dokumen_identitas: v.dokumen_identitas,
      };
    },
  };

  const fileStorage: VerificationFileStorage = {
    async save(filename, content) {
      const relativePath = `verifications/${filename}`;
      const absPath = join(tempRoot, filename);
      await Bun.write(absPath, content);
      savedFiles.push(relativePath);
      return { relativePath };
    },
    async remove(relativePath) {
      removedFiles.push(relativePath);
    },
    readAbsolutePath(relativePath) {
      return join(tempRoot, relativePath.replace(/^verifications\//, ''));
    },
  };

  const service = createSellerVerificationService(repo, fileStorage);
  const authMiddleware = createAuthMiddleware(async (hash) => {
    const entry = tokens.get(hash);
    if (!entry) return null;
    const user = users.get(entry.userId);
    if (!user) return null;
    return { tokenId: entry.tokenId, expiresAt: new Date(Date.now() + 60_000), user };
  });

  const app = createApp({
    sellerVerification: { service, authMiddleware },
  });

  return {
    app,
    buyerToken,
    otherBuyerToken,
    adminToken,
    sellers,
    verifications,
    savedFiles,
    removedFiles,
  };
}

function buildValidFormData(doc?: File) {
  const fd = new FormData();
  fd.append('nama_usaha', 'Bank Sampah Uji Coba Martapura');
  fd.append('jenis_usaha', 'bank_sampah');
  fd.append('kecamatan', 'Banjarmasin Timur');
  fd.append('alamat', 'Jl. A. Yani Km 4,5 Gg. Hijau No. 5, Banjarmasin Timur');
  fd.append('deskripsi_usaha', 'Pengolahan sampah dapur menjadi kompos padat.');
  fd.append('latitude', '-3.3245');
  fd.append('longitude', '114.6142');
  if (doc) {
    fd.append('dokumen_identitas', doc);
  }
  return fd;
}

describe('Modul 2 — Verifikasi Penjual (FR-02)', () => {
  it('alur lengkap: belum_diajukan -> ajukan -> 409 saat menunggu -> ajukan ulang setelah ditolak -> 409 saat terverifikasi', async () => {
    const { app, buyerToken, otherBuyerToken, adminToken, sellers, verifications } =
      await createVerificationHarness();

    // Guest ditolak 401
    expect((await app.request('/api/v1/seller/verification')).status).toBe(401);
    // Admin ditolak 403
    expect(
      (
        await app.request('/api/v1/seller/verification', {
          headers: { Authorization: `Bearer ${adminToken}` },
        })
      ).status
    ).toBe(403);

    // Pembeli baru melihat belum_diajukan
    const initialRes = await app.request('/api/v1/seller/verification', {
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    expect(initialRes.status).toBe(200);
    const initialJson = (await initialRes.json()) as {
      data: { status_verifikasi: string; profil_penjual: null; riwayat_verifikasi: unknown[] };
    };
    expect(initialJson.data.status_verifikasi).toBe('belum_diajukan');
    expect(initialJson.data.profil_penjual).toBeNull();
    expect(initialJson.data.riwayat_verifikasi).toHaveLength(0);

    // Submit verifikasi pertama
    const pdfDoc = new File(['%PDF-1.4 dummy'], 'sk-mitra.pdf', { type: 'application/pdf' });
    const submitRes = await app.request('/api/v1/seller/verification', {
      method: 'POST',
      headers: { Authorization: `Bearer ${buyerToken}` },
      body: buildValidFormData(pdfDoc),
    });
    expect(submitRes.status).toBe(201);
    const submitJson = (await submitRes.json()) as {
      data: {
        user: { peran: string };
        profil_penjual: { id_penjual: number; status_verifikasi: string; latitude: number };
        verifikasi: { id_verifikasi: number; dokumen_identitas: string; status: string };
      };
    };
    expect(submitJson.data.user.peran).toBe('penjual');
    expect(submitJson.data.profil_penjual.status_verifikasi).toBe('menunggu');
    expect(submitJson.data.profil_penjual.latitude).toBe(-3.3245);
    expect(submitJson.data.verifikasi.dokumen_identitas.startsWith('verifications/')).toBe(true);

    const verifId = submitJson.data.verifikasi.id_verifikasi;
    const sellerId = submitJson.data.profil_penjual.id_penjual;

    // Akses dokumen privat: pemilik 200, admin 200, pembeli lain 403
    expect(
      (
        await app.request(`/api/v1/verifications/${verifId}/document`, {
          headers: { Authorization: `Bearer ${buyerToken}` },
        })
      ).status
    ).toBe(200);
    expect(
      (
        await app.request(`/api/v1/verifications/${verifId}/document`, {
          headers: { Authorization: `Bearer ${adminToken}` },
        })
      ).status
    ).toBe(200);
    expect(
      (
        await app.request(`/api/v1/verifications/${verifId}/document`, {
          headers: { Authorization: `Bearer ${otherBuyerToken}` },
        })
      ).status
    ).toBe(403);

    // Ajukan lagi saat masih menunggu -> 409
    const dupRes = await app.request('/api/v1/seller/verification', {
      method: 'POST',
      headers: { Authorization: `Bearer ${buyerToken}` },
      body: buildValidFormData(new File(['%PDF-1.4'], 'baru.pdf', { type: 'application/pdf' })),
    });
    expect(dupRes.status).toBe(409);

    // Simulasi ditolak admin -> boleh ajukan ulang, riwayat tersimpan
    sellers.get(sellerId)!.status_verifikasi = 'ditolak';
    verifications.get(verifId)!.status = 'ditolak';
    verifications.get(verifId)!.catatan = 'Foto dokumen kurang jelas.';

    const resubmitRes = await app.request('/api/v1/seller/verification', {
      method: 'POST',
      headers: { Authorization: `Bearer ${buyerToken}` },
      body: buildValidFormData(new File(['img'], 'ktp-baru.jpg', { type: 'image/jpeg' })),
    });
    expect(resubmitRes.status).toBe(201);

    const statusAfterResubmit = (await (
      await app.request('/api/v1/seller/verification', {
        headers: { Authorization: `Bearer ${buyerToken}` },
      })
    ).json()) as { data: { status_verifikasi: string; riwayat_verifikasi: unknown[] } };
    expect(statusAfterResubmit.data.status_verifikasi).toBe('menunggu');
    expect(statusAfterResubmit.data.riwayat_verifikasi).toHaveLength(2);

    // Simulasi sudah terverifikasi -> 409
    sellers.get(sellerId)!.status_verifikasi = 'terverifikasi';
    const verifiedRes = await app.request('/api/v1/seller/verification', {
      method: 'POST',
      headers: { Authorization: `Bearer ${buyerToken}` },
      body: buildValidFormData(new File(['img'], 'lagi.png', { type: 'image/png' })),
    });
    expect(verifiedRes.status).toBe(409);
  });

  it('validasi multipart: menolak tanpa dokumen, MIME tidak sah, ukuran > 5 MB, dan kecamatan ilegal', async () => {
    const { app, buyerToken } = await createVerificationHarness();

    // Tanpa dokumen
    const noDoc = await app.request('/api/v1/seller/verification', {
      method: 'POST',
      headers: { Authorization: `Bearer ${buyerToken}` },
      body: buildValidFormData(),
    });
    expect(noDoc.status).toBe(422);

    // MIME tidak didukung
    const badMime = await app.request('/api/v1/seller/verification', {
      method: 'POST',
      headers: { Authorization: `Bearer ${buyerToken}` },
      body: buildValidFormData(new File(['hi'], 'doc.txt', { type: 'text/plain' })),
    });
    expect(badMime.status).toBe(422);

    // Ukuran > 5 MB
    const bigFile = new File([new Uint8Array(MAX_UPLOAD_BYTES + 1)], 'besar.pdf', {
      type: 'application/pdf',
    });
    const tooBig = await app.request('/api/v1/seller/verification', {
      method: 'POST',
      headers: { Authorization: `Bearer ${buyerToken}` },
      body: buildValidFormData(bigFile),
    });
    expect(tooBig.status).toBe(422);

    // Kecamatan di luar 5 kecamatan Banjarmasin
    const badKec = buildValidFormData(
      new File(['%PDF-1.4'], 'sk.pdf', { type: 'application/pdf' })
    );
    badKec.set('kecamatan', 'Banjarbaru');
    const badKecRes = await app.request('/api/v1/seller/verification', {
      method: 'POST',
      headers: { Authorization: `Bearer ${buyerToken}` },
      body: badKec,
    });
    expect(badKecRes.status).toBe(422);
  });

  it('membersihkan file privat jika transaksi database gagal', async () => {
    const { app, buyerToken, savedFiles, removedFiles } = await createVerificationHarness({
      failNextTransaction: true,
    });

    const res = await app.request('/api/v1/seller/verification', {
      method: 'POST',
      headers: { Authorization: `Bearer ${buyerToken}` },
      body: buildValidFormData(new File(['%PDF-1.4'], 'sk.pdf', { type: 'application/pdf' })),
    });

    expect(res.status).toBe(500);
    expect(savedFiles).toHaveLength(1);
    expect(removedFiles).toEqual(savedFiles);
  });
});
