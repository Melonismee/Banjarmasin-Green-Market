import type { AccountStatus, SellerVerificationStatus, UserRole } from '../lib/enums';

export interface AuthSellerProfile {
  id_penjual: number;
  nama_usaha: string;
  jenis_usaha: string;
  kecamatan: string;
  alamat: string;
  latitude: number | null;
  longitude: number | null;
  status_verifikasi: SellerVerificationStatus;
}

export interface AuthUser {
  id_pengguna: number;
  nama: string;
  email: string;
  no_telepon: string | null;
  kecamatan: string | null;
  peran: UserRole;
  status_akun: AccountStatus;
  profil_penjual: AuthSellerProfile | null;
}

export interface AppVariables {
  user?: AuthUser;
  tokenId?: number;
  tokenHash?: string;
}

export interface AppEnv {
  Variables: AppVariables;
}
