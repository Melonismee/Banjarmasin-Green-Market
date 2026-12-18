'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '@/components/providers/AppProviders';
import { EmptyState, Skeleton } from '@/components/ui/Feedback';

export default function AuthGuard({
  children,
  allowedRoles = null,
  requireVerifiedSeller = false,
}) {
  const { user, isAuthenticated, isLoading, isLoggingOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && !isAuthenticated && !isLoggingOut) {
      const nextParam = encodeURIComponent(pathname || '/');
      router.replace(`/masuk?redirect=${nextParam}`);
    }
  }, [isLoading, isAuthenticated, isLoggingOut, pathname, router]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="mx-auto max-w-[1296px] px-4 py-12 sm:px-6 lg:px-8">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="mt-4 h-40 w-full" />
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.peran)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <EmptyState
          icon={ShieldAlert}
          title="Akses tidak tersedia untuk peran akun ini"
          description="Halaman ini hanya dapat dibuka oleh akun dengan peran yang sesuai."
          action={
            <Link
              href={user.peran === 'admin' ? '/admin' : '/'}
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-primary-hover"
            >
              Kembali ke beranda
            </Link>
          }
        />
      </div>
    );
  }

  if (requireVerifiedSeller && user.profil_penjual?.status_verifikasi !== 'terverifikasi') {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <EmptyState
          icon={ShieldAlert}
          title="Verifikasi penjual diperlukan"
          description="Lengkapi pendaftaran dan tunggu persetujuan admin sebelum mengelola produk dan dasbor penjual."
          action={
            <Link
              href="/penjual/verifikasi"
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-primary-hover"
            >
              Lihat status verifikasi
            </Link>
          }
        />
      </div>
    );
  }

  return children;
}
