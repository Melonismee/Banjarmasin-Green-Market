'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import { registerSchema } from '@/lib/validators/auth.schema';
import { authService } from '@/services/auth.service';
import { useAuth } from '@/components/providers/AppProviders';
import AuthTabs from '@/components/features/auth/AuthTabs';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Button from '@/components/ui/Button';
import { Alert } from '@/components/ui/Feedback';
import { KECAMATAN_BANJARMASIN } from '@/lib/constants';

export default function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setSession } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  const redirectTo = searchParams.get('redirect') || '';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: {
      nama: '',
      email: '',
      no_telepon: '',
      kecamatan: '',
      kata_sandi: '',
    },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const res = await authService.register(values);
      const { token, user } = res.data;
      setSession(token, user);

      if (redirectTo && redirectTo.startsWith('/')) {
        router.replace(redirectTo);
        return;
      }
      router.replace('/');
    } catch (err) {
      setServerError(err?.message || 'Pendaftaran belum berhasil. Silakan periksa isian Anda.');
    }
  };

  return (
    <Card padding="lg" className="space-y-6">
      <AuthTabs active="daftar" />

      <div>
        <h1 className="text-xl font-semibold text-ink-primary">Buat akun</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Gunakan akun untuk menghubungi penjual dan mengajukan pesanan produk olahan limbah organik.
        </p>
      </div>

      {serverError && <Alert tone="danger">{serverError}</Alert>}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <Input
          label="Nama lengkap"
          type="text"
          placeholder="Masukkan nama lengkap"
          autoComplete="name"
          enterKeyHint="next"
          required
          error={errors.nama?.message}
          {...register('nama')}
        />

        <Input
          label="Email"
          type="email"
          placeholder="Masukkan alamat email"
          autoComplete="username"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="next"
          required
          error={errors.email?.message}
          {...register('email')}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Nomor telepon"
            type="tel"
            inputMode="tel"
            placeholder="08xxxxxxxxxx"
            autoComplete="tel"
            optional
            error={errors.no_telepon?.message}
            {...register('no_telepon')}
          />

          <Select
            label="Kecamatan"
            placeholder="Pilih kecamatan"
            options={KECAMATAN_BANJARMASIN}
            optional
            error={errors.kecamatan?.message}
            {...register('kecamatan')}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="register-password" className="text-sm font-medium text-ink-primary">
              Kata sandi
              <span className="ml-0.5 text-status-danger-text" aria-hidden="true">
                *
              </span>
            </label>
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-pressed={showPassword}
              className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary hover:text-ink-primary"
            >
              {showPassword ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  <span>Sembunyikan</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  <span>Tampilkan</span>
                </>
              )}
            </button>
          </div>
          <input
            id="register-password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Buat kata sandi minimal 8 karakter"
            autoComplete="new-password"
            enterKeyHint="done"
            required
            aria-invalid={errors.kata_sandi ? 'true' : undefined}
            className={[
              'min-h-11 w-full rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-muted transition-colors',
              errors.kata_sandi
                ? 'border-status-danger-text focus:border-status-danger-text'
                : 'border-border-strong hover:border-ink-muted focus:border-brand-primary',
            ].join(' ')}
            {...register('kata_sandi')}
          />
          {errors.kata_sandi?.message ? (
            <p role="alert" className="text-xs text-status-danger-text">
              {errors.kata_sandi.message}
            </p>
          ) : (
            <p className="text-xs text-ink-muted">Gunakan minimal 8 karakter.</p>
          )}
        </div>

        <Button type="submit" variant="primary" fullWidth loading={isSubmitting} loadingText="Membuat akun...">
          Buat Akun
        </Button>
      </form>

      {/* Catatan Pendaftaran Penjual sesuai Figma 11:27 */}
      <div className="rounded-xl border border-border-default bg-earth-soft px-4 py-3 text-xs leading-relaxed text-ink-secondary">
        <p className="font-medium text-ink-primary">Pendaftaran penjual (Bank Sampah / KSM / UMKM)</p>
        <p className="mt-1">
          Setelah akun dibuat, lengkapi identitas mitra dan dokumen pendukung melalui menu Pendaftaran dan Verifikasi Penjual.
        </p>
      </div>
    </Card>
  );
}
