'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

export default function AuthTabs({ active }) {
  const searchParams = useSearchParams();
  const qs = searchParams.toString();
  const suffix = qs ? `?${qs}` : '';

  return (
    <div
      role="tablist"
      aria-label="Pilihan masuk atau daftar akun"
      className="grid grid-cols-2 rounded-xl border border-border-default bg-surface-subtle p-1"
    >
      <Link
        href={`/masuk${suffix}`}
        role="tab"
        aria-selected={active === 'masuk'}
        className={[
          'flex min-h-10 items-center justify-center rounded-lg text-sm font-medium transition-colors',
          active === 'masuk'
            ? 'bg-surface text-ink-primary shadow-xs'
            : 'text-ink-secondary hover:text-ink-primary',
        ].join(' ')}
      >
        Masuk
      </Link>
      <Link
        href={`/daftar${suffix}`}
        role="tab"
        aria-selected={active === 'daftar'}
        className={[
          'flex min-h-10 items-center justify-center rounded-lg text-sm font-medium transition-colors',
          active === 'daftar'
            ? 'bg-surface text-ink-primary shadow-xs'
            : 'text-ink-secondary hover:text-ink-primary',
        ].join(' ')}
      >
        Daftar
      </Link>
    </div>
  );
}
