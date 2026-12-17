'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { Eye, EyeOff } from 'lucide-react';
import { loginSchema } from '@/lib/validators/auth.schema';
import { authService } from '@/services/auth.service';
import { catalogService } from '@/services/catalog.service';
import { isMockApiEnabled } from '@/lib/api-client';
import { useAuth } from '@/components/providers/AppProviders';
import AuthTabs from '@/components/features/auth/AuthTabs';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { Alert } from '@/components/ui/Feedback';
import { formatRupiah, resolveMediaUrl } from '@/lib/format';

const DEMO_ACCOUNTS = [
  { label: 'Pembeli', email: 'pembeli1@demo.bgm.id', desc: 'Budi Santoso' },
  { label: 'Penjual Terverifikasi', email: 'bahagia@demo.bgm.id', desc: 'Bank Sampah IKM Bahagia' },
  { label: 'Penjual Menunggu', email: 'basirih@demo.bgm.id', desc: 'UMKM Maggot Basirih' },
  { label: 'Admin', email: 'admin@demo.bgm.id', desc: 'Pengelola Platform' },
];

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setSession } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  const redirectTo = searchParams.get('redirect') || '';
  const produkId = searchParams.get('produk') || '';

  const productContextQuery = useQuery({
    queryKey: ['auth-product-context', produkId],
    queryFn: () => catalogService.getProductById(produkId),
    enabled: Boolean(produkId),
  });

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: {
      email: '',
      kata_sandi: '',
    },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const res = await authService.login(values);
      const { token, user } = res.data;
      setSession(token, user);

      if (redirectTo && redirectTo.startsWith('/')) {
        router.replace(redirectTo);
        return;
      }
      if (user.peran === 'admin') {
        router.replace('/admin');
        return;
      }
      if (user.peran === 'penjual' && user.profil_penjual?.status_verifikasi === 'terverifikasi') {
        router.replace('/penjual/dasbor');
        return;
      }
      router.replace('/');
    } catch (err) {
      setServerError(err?.message || 'Gagal masuk. Periksa kembali email dan kata sandi Anda.');
    }
  };

  const fillDemoAccount = (email) => {
    setValue('email', email, { shouldValidate: true });
    setValue('kata_sandi', 'password', { shouldValidate: true });
    setServerError('');
  };

  const contextProduct = productContextQuery.data?.data;

  return (
    <Card padding="lg" className="space-y-6">
      <AuthTabs active="masuk" />

      <div>
        <h1 className="text-xl font-semibold text-ink-primary">Masuk ke akun Anda</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Gunakan email dan kata sandi terdaftar untuk menghubungi penjual atau mengelola pesanan.
        </p>
      </div>

      {/* Blok Konteks Produk Asal sesuai Figma 11:2 */}
      {contextProduct && (
        <div className="flex items-center gap-3.5 rounded-xl border border-border-default bg-surface-subtle p-3.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolveMediaUrl(contextProduct.foto_utama)}
            alt={contextProduct.nama_produk}
            className="h-14 w-16 shrink-0 rounded-lg border border-border-default object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink-primary">{contextProduct.nama_produk}</p>
            <p className="text-xs tabular-nums text-ink-secondary">
              {formatRupiah(contextProduct.harga)} / {contextProduct.satuan}
            </p>
            <p className="mt-0.5 text-xs text-brand-ink">Masuk untuk melanjutkan proses pada produk ini</p>
          </div>
        </div>
      )}

      {serverError && <Alert tone="danger">{serverError}</Alert>}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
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

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className="text-sm font-medium text-ink-primary">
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
            id="login-password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Masukkan kata sandi"
            autoComplete="current-password"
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
          {errors.kata_sandi?.message && (
            <p role="alert" className="text-xs text-status-danger-text">
              {errors.kata_sandi.message}
            </p>
          )}
        </div>

        <Button type="submit" variant="primary" fullWidth loading={isSubmitting} loadingText="Sedang masuk...">
          Masuk
        </Button>
      </form>

      {isMockApiEnabled() && (
        <div className="space-y-2.5 border-t border-border-default pt-4">
          <p className="text-xs font-medium text-ink-secondary">
            Akun uji cepat (mode data dummy demo UAS)
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => fillDemoAccount(acc.email)}
                className="flex flex-col items-start rounded-lg border border-border-default bg-surface-subtle px-3 py-2 text-left transition-colors hover:border-brand-primary hover:bg-brand-primary-soft/50"
              >
                <span className="text-xs font-medium text-ink-primary">{acc.label}</span>
                <span className="truncate text-[11px] text-ink-muted">{acc.desc}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
