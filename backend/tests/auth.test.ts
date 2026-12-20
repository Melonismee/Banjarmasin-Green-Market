import { describe, expect, it } from 'bun:test';
import { createApp } from '../src/app';
import { createAuthMiddleware } from '../src/middleware/auth.middleware';
import {
  createAuthService,
  type AuthRepository,
  type PublicUserDto,
} from '../src/services/auth.service';

interface StoredUser {
  user: PublicUserDto;
  kata_sandi_hash: string;
}

interface StoredToken {
  id_token: number;
  id_pengguna: number;
  token_hash: string;
  kedaluwarsa_pada: Date;
}

function createInMemoryAuthHarness() {
  let nextUserId = 1;
  let nextTokenId = 1;
  const users = new Map<number, StoredUser>();
  const tokens = new Map<number, StoredToken>();

  const repo: AuthRepository = {
    async findByEmail(email) {
      for (const entry of users.values()) {
        if (entry.user.email === email) return entry;
      }
      return null;
    },
    async findById(idPengguna) {
      return users.get(idPengguna) ?? null;
    },
    async createUser(input) {
      const id = nextUserId++;
      const user: PublicUserDto = {
        id_pengguna: id,
        nama: input.nama,
        email: input.email,
        no_telepon: input.no_telepon,
        kecamatan: input.kecamatan,
        peran: 'pembeli',
        status_akun: 'aktif',
        dibuat_pada: new Date().toISOString(),
        profil_penjual: null,
      };
      users.set(id, { user, kata_sandi_hash: input.kata_sandi_hash });
      return user;
    },
    async updateUser(idPengguna, input) {
      const existing = users.get(idPengguna);
      if (!existing) return null;
      const updatedUser: PublicUserDto = {
        ...existing.user,
        nama: input.nama,
        no_telepon: input.no_telepon,
        kecamatan: input.kecamatan,
      };
      users.set(idPengguna, {
        user: updatedUser,
        kata_sandi_hash: input.kata_sandi_hash ?? existing.kata_sandi_hash,
      });
      return updatedUser;
    },
    async createAccessToken(input) {
      const id = nextTokenId++;
      tokens.set(id, {
        id_token: id,
        id_pengguna: input.id_pengguna,
        token_hash: input.token_hash,
        kedaluwarsa_pada: input.kedaluwarsa_pada,
      });
      return { id_token: id };
    },
    async revokeAccessToken(idToken) {
      tokens.delete(idToken);
    },
  };

  const authService = createAuthService(repo);
  const authMiddleware = createAuthMiddleware(async (tokenHash) => {
    for (const tok of tokens.values()) {
      if (tok.token_hash === tokenHash) {
        const record = users.get(tok.id_pengguna);
        if (!record) return null;
        return {
          tokenId: tok.id_token,
          expiresAt: tok.kedaluwarsa_pada,
          user: record.user,
        };
      }
    }
    return null;
  });

  const app = createApp({ auth: { authService, authMiddleware } });

  return { app, users, tokens };
}

describe('Modul 1 — Autentikasi & Profil (FR-01)', () => {
  it('register -> me -> update profil & sandi -> logout -> token dicabut', async () => {
    const { app } = createInMemoryAuthHarness();

    // 1. Register akun baru
    const regRes = await app.request('/api/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nama: 'Rina Maulida',
        email: 'Rina.Uji@Demo.BGM.id ',
        kata_sandi: 'password123',
        no_telepon: '081234567890',
        kecamatan: 'Banjarmasin Tengah',
      }),
    });

    expect(regRes.status).toBe(201);
    const regJson = (await regRes.json()) as {
      success: boolean;
      data: { token: string; user: Record<string, unknown> };
    };
    expect(regJson.success).toBe(true);
    expect(regJson.data.token.startsWith('bgm_')).toBe(true);
    expect(regJson.data.user.email).toBe('rina.uji@demo.bgm.id');
    expect(regJson.data.user.peran).toBe('pembeli');
    expect(regJson.data.user.kata_sandi_hash).toBeUndefined();

    const token = regJson.data.token;

    // 2. GET /auth/me dengan token valid
    const meRes = await app.request('/api/v1/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(meRes.status).toBe(200);
    const meJson = (await meRes.json()) as { success: boolean; data: Record<string, unknown> };
    expect(meJson.data.nama).toBe('Rina Maulida');
    expect(meJson.data.kata_sandi_hash).toBeUndefined();

    // 3. PUT /profile mengubah nama, kecamatan & kata sandi
    const badPwdRes = await app.request('/api/v1/profile', {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        nama: 'Rina Maulida Update',
        no_telepon: '081299990000',
        kecamatan: 'Banjarmasin Timur',
        kata_sandi_lama: 'salah123',
        kata_sandi_baru: 'passwordBaru99',
      }),
    });
    expect(badPwdRes.status).toBe(422);

    const updRes = await app.request('/api/v1/profile', {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        nama: 'Rina Maulida Update',
        no_telepon: '081299990000',
        kecamatan: 'Banjarmasin Timur',
        kata_sandi_lama: 'password123',
        kata_sandi_baru: 'passwordBaru99',
      }),
    });
    expect(updRes.status).toBe(200);
    const updJson = (await updRes.json()) as { data: Record<string, unknown> };
    expect(updJson.data.nama).toBe('Rina Maulida Update');
    expect(updJson.data.kecamatan).toBe('Banjarmasin Timur');

    // 4. Logout mencabut token
    const outRes = await app.request('/api/v1/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(outRes.status).toBe(200);

    const meAfterOut = await app.request('/api/v1/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(meAfterOut.status).toBe(401);

    // 5. Login ulang dengan kata sandi baru berhasil, sandi lama ditolak
    const oldLogin = await app.request('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'rina.uji@demo.bgm.id', kata_sandi: 'password123' }),
    });
    expect(oldLogin.status).toBe(401);

    const newLogin = await app.request('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'rina.uji@demo.bgm.id', kata_sandi: 'passwordBaru99' }),
    });
    expect(newLogin.status).toBe(200);
  });

  it('menolak registrasi email duplikat & kata sandi pendek dengan 422 Bahasa Indonesia', async () => {
    const { app } = createInMemoryAuthHarness();

    const shortPwd = await app.request('/api/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nama: 'Budi',
        email: 'budi@demo.bgm.id',
        kata_sandi: '123',
      }),
    });
    expect(shortPwd.status).toBe(422);
    const shortJson = (await shortPwd.json()) as { errors: { kata_sandi?: string[] } };
    expect(shortJson.errors.kata_sandi?.[0]).toContain('8 karakter');

    const first = await app.request('/api/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nama: 'Budi Santoso',
        email: 'budi@demo.bgm.id',
        kata_sandi: 'password123',
      }),
    });
    expect(first.status).toBe(201);

    const dup = await app.request('/api/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nama: 'Budi Lain',
        email: 'BUDI@demo.bgm.id',
        kata_sandi: 'password123',
      }),
    });
    expect(dup.status).toBe(422);
    const dupJson = (await dup.json()) as { errors: { email?: string[] } };
    expect(dupJson.errors.email?.[0]).toContain('sudah digunakan');
  });

  it('menolak login akun ditangguhkan dengan 403 dan GET /auth/me tanpa token dengan 401', async () => {
    const { app, users } = createInMemoryAuthHarness();
    const hash = await Bun.password.hash('password', { algorithm: 'bcrypt', cost: 10 });

    users.set(99, {
      kata_sandi_hash: hash,
      user: {
        id_pengguna: 99,
        nama: 'Akun Ditangguhkan',
        email: 'suspend@demo.bgm.id',
        no_telepon: null,
        kecamatan: null,
        peran: 'pembeli',
        status_akun: 'ditangguhkan',
        dibuat_pada: new Date().toISOString(),
        profil_penjual: null,
      },
    });

    const loginRes = await app.request('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'suspend@demo.bgm.id', kata_sandi: 'password' }),
    });
    expect(loginRes.status).toBe(403);

    const meRes = await app.request('/api/v1/auth/me');
    expect(meRes.status).toBe(401);
  });

  it('kompatibel dengan hash bcrypt $2y$10$ bawaan PHP/Laravel', async () => {
    const { app, users } = createInMemoryAuthHarness();
    users.set(1, {
      kata_sandi_hash: '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
      user: {
        id_pengguna: 1,
        nama: 'Budi Demo',
        email: 'pembeli1@demo.bgm.id',
        no_telepon: '081100000005',
        kecamatan: 'Banjarmasin Timur',
        peran: 'pembeli',
        status_akun: 'aktif',
        dibuat_pada: new Date().toISOString(),
        profil_penjual: null,
      },
    });

    const res = await app.request('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'pembeli1@demo.bgm.id', kata_sandi: 'password' }),
    });
    expect(res.status).toBe(200);
  });
});
