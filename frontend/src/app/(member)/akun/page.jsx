'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Flag, ShieldCheck, Store } from 'lucide-react';
import { useAuth } from '@/components/providers/AppProviders';
import { authService } from '@/services/auth.service';
import { profileSchema } from '@/lib/validators/auth.schema';
import { KECAMATAN_BANJARMASIN, STATUS_VERIFIKASI_META, getStatusMeta } from '@/lib/constants';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Button from '@/components/ui/Button';
import { Alert } from '@/components/ui/Feedback';

const ROLE_LABEL = {
  pembeli: 'Pembeli',
  penjual: 'Mitra Penjual',
  admin: 'Admin Pengelola',
};

export default function ProfilSayaPage() {
  const { user, token, setSession } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(profileSchema),
    mode: 'onBlur',
    defaultValues: {
      nama: user?.nama || '',
      no_telepon: user?.no_telepon || '',
      kecamatan: user?.kecamatan || '',
    },
  });

  useEffect(() => {
    if (user) {
      reset({
        nama: user.nama || '',
        no_telepon: user.no_telepon || '',
        kecamatan: user.kecamatan || '',
      });
    }
  }, [user, reset]);

  const onSubmit = async (values) => {
    setFeedback(null);
    try {
      const res = await authService.updateProfile(values);
      setSession(token, res.data);
      setIsEditing(false);
      setFeedback({ tone: 'success', text: 'Perubahan data akun berhasil disimpan.' });
    } catch (err) {
      setFeedback({ tone: 'danger', text: err?.message || 'Gagal menyimpan perubahan profil.' });
    }
  };

  if (!user) return null;

  const sellerProfile = user.profil_penjual;
  const verifMeta = sellerProfile
    ? getStatusMeta(STATUS_VERIFIKASI_META, sellerProfile.status_verifikasi)
    : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink-primary sm:text-[26px]">Profil saya</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Kelola data akun dan informasi kontak yang digunakan saat bertransaksi di Banjarmasin Green Market.
        </p>
      </div>

      {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}

      {/* Kartu Data Akun sesuai Figma 14:2 */}
      <Card padding="lg" className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-default pb-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg font-semibold text-ink-primary">Data akun</h2>
            <Badge tone="neutral">{ROLE_LABEL[user.peran] || user.peran}</Badge>
            {verifMeta && (
              <Badge tone={verifMeta.tone} dot>
                {verifMeta.label}
              </Badge>
            )}
          </div>
          {!isEditing && (
            <Button variant="secondary" size="sm" onClick={() => setIsEditing(true)}>
              Edit profil
            </Button>
          )}
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <Input
            label="Nama lengkap"
            disabled={!isEditing}
            required
            error={errors.nama?.message}
            {...register('nama')}
          />

          <Input
            label="Email"
            type="email"
            value={user.email}
            disabled
            helperText="Alamat email digunakan untuk masuk ke akun dan tidak dapat diubah."
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Nomor telepon"
              type="tel"
              placeholder="08xxxxxxxxxx"
              disabled={!isEditing}
              optional
              error={errors.no_telepon?.message}
              {...register('no_telepon')}
            />

            <Select
              label="Kecamatan"
              placeholder="Pilih kecamatan di Banjarmasin"
              options={KECAMATAN_BANJARMASIN}
              disabled={!isEditing}
              optional
              error={errors.kecamatan?.message}
              {...register('kecamatan')}
            />
          </div>

          {isEditing && (
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border-default pt-4">
              <Button
                variant="secondary"
                onClick={() => {
                  reset({
                    nama: user.nama || '',
                    no_telepon: user.no_telepon || '',
                    kecamatan: user.kecamatan || '',
                  });
                  setIsEditing(false);
                }}
              >
                Batal
              </Button>
              <Button type="submit" variant="primary" loading={isSubmitting} loadingText="Menyimpan...">
                Simpan perubahan
              </Button>
            </div>
          )}
        </form>
      </Card>

      {/* Blok Akses Pengajuan Penjual sesuai Figma 63:1492 */}
      {user.peran !== 'admin' && (
        <Card padding="lg" className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-primary-soft text-brand-primary">
              {sellerProfile?.status_verifikasi === 'terverifikasi' ? (
                <ShieldCheck className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Store className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              )}
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink-primary">
                {sellerProfile
                  ? sellerProfile.nama_usaha
                  : 'Ingin menjual produk olahan limbah organik?'}
              </h2>
              <p className="mt-1 text-sm text-ink-secondary">
                {sellerProfile?.status_verifikasi === 'terverifikasi'
                  ? 'Usaha Anda telah terverifikasi. Kelola stok produk dan pesanan masuk melalui Dasbor Penjual.'
                  : sellerProfile
                    ? 'Pantau status verifikasi mitra atau lengkapi kembali data pengajuan Anda.'
                    : 'Daftarkan bank sampah, KSM, atau UMKM Anda untuk mulai memasarkan kompos, pupuk cair, atau pakan maggot.'}
              </p>
            </div>
          </div>

          <Link
            href={sellerProfile?.status_verifikasi === 'terverifikasi' ? '/penjual/dasbor' : '/penjual/verifikasi'}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium text-ink-primary transition-colors hover:bg-surface-subtle"
          >
            <span>
              {sellerProfile?.status_verifikasi === 'terverifikasi'
                ? 'Buka Dasbor Penjual'
                : sellerProfile
                  ? 'Lihat status verifikasi'
                  : 'Ajukan Verifikasi Penjual'}
            </span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </Link>
        </Card>
      )}

      {/* Pintasan Laporan Ketidaksesuaian (FR-12) */}
      {user.peran !== 'admin' && (
        <Card padding="lg" className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-subtle text-ink-secondary">
              <Flag className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink-primary">Laporan ketidaksesuaian</h2>
              <p className="mt-1 text-sm text-ink-secondary">
                Pantau tindak lanjut admin atas laporan produk atau pesanan yang pernah Anda kirimkan.
              </p>
            </div>
          </div>

          <Link
            href="/laporan"
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium text-ink-primary transition-colors hover:bg-surface-subtle"
          >
            <span>Lihat Laporan Saya</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </Link>
        </Card>
      )}
    </div>
  );
}
