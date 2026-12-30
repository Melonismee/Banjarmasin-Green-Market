'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Menu, X, Sprout, LogOut, User } from 'lucide-react';
import { useAuth } from '@/components/providers/AppProviders';
import { notificationService } from '@/services/notification.service';

function getNavItems(user) {
  if (!user) {
    return [
      { href: '/katalog', label: 'Katalog' },
      { href: '/penjual/verifikasi', label: 'Daftar sebagai penjual' },
      { href: '/panduan', label: 'Panduan' },
    ];
  }

  if (user.peran === 'admin') {
    return [
      { href: '/admin', label: 'Dasbor Admin' },
      { href: '/admin/moderasi', label: 'Verifikasi dan Moderasi' },
    ];
  }

  const isVerifiedSeller =
    user.peran === 'penjual' && user.profil_penjual?.status_verifikasi === 'terverifikasi';

  if (isVerifiedSeller) {
    return [
      { href: '/penjual/dasbor', label: 'Dasbor' },
      { href: '/penjual/produk', label: 'Produk Saya' },
      { href: '/penjual/pesanan', label: 'Pesanan Masuk' },
      { href: '/chat', label: 'Chat' },
      { href: '/notifikasi', label: 'Notifikasi' },
      { href: '/panduan', label: 'Panduan' },
    ];
  }

  return [
    { href: '/katalog', label: 'Katalog' },
    { href: '/pesanan', label: 'Pesanan Saya' },
    { href: '/chat', label: 'Chat' },
    { href: '/notifikasi', label: 'Notifikasi' },
    { href: '/panduan', label: 'Panduan' },
  ];
}

export default function Navbar({ unreadCount = 0 }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerRef = useRef(null);

  const unreadQuery = useQuery({
    queryKey: ['unread-notifications-count', user?.id_pengguna],
    queryFn: () => notificationService.getUnreadCount(),
    enabled: Boolean(isAuthenticated && user && user.peran !== 'admin'),
    refetchInterval: 15000,
  });

  const liveUnreadCount = unreadCount || unreadQuery.data?.data?.unread_count || 0;

  const navItems = getNavItems(user);
  const brandHref = user?.peran === 'admin' ? '/admin' : '/';

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;
    if (drawerOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [drawerOpen]);

  const handleLogout = async () => {
    setDrawerOpen(false);
    await logout();
    router.replace('/');
  };

  const isActiveLink = (href) => {
    if (href === '/' || href === '/admin') return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border-default bg-surface">
      <div className="mx-auto flex h-[72px] max-w-[1296px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href={brandHref}
          className="inline-flex min-w-0 items-center gap-2.5 text-sm font-semibold tracking-tight text-ink-primary transition-colors hover:text-brand-ink sm:text-base"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-primary-soft text-brand-primary">
            <Sprout className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <span className="truncate">Banjarmasin Green Market</span>
        </Link>

        <nav aria-label="Navigasi utama" className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => {
            const active = isActiveLink(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={[
                  'inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-brand-primary-soft text-brand-ink'
                    : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary',
                ].join(' ')}
              >
                <span>{item.label}</span>
                {item.href === '/notifikasi' && liveUnreadCount > 0 && (
                  <span className="rounded-md bg-brand-primary px-1.5 py-0.5 text-xs font-medium tabular-nums text-white">
                    {liveUnreadCount}
                  </span>
                )}
              </Link>
            );
          })}

          <div data-tour="nav-account-desktop" className="ml-2 flex items-center gap-2 border-l border-border-default pl-3">
            {!isAuthenticated ? (
              <Link
                href="/masuk"
                className="inline-flex min-h-10 items-center justify-center rounded-lg bg-brand-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-primary-hover"
              >
                Masuk / Daftar
              </Link>
            ) : (
              <>
                <Link
                  href="/akun"
                  className={[
                    'inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
                    isActiveLink('/akun')
                      ? 'border-brand-primary bg-brand-primary-soft text-brand-ink'
                      : 'border-border-strong bg-surface text-ink-primary hover:bg-surface-subtle',
                  ].join(' ')}
                >
                  <User className="h-4 w-4 text-ink-secondary" strokeWidth={1.5} aria-hidden="true" />
                  <span>{user?.peran === 'admin' ? 'Akun Admin' : 'Akun Saya'}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Keluar dari akun"
                  title="Keluar"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-status-danger-text"
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </nav>

        <button
          type="button"
          data-tour="nav-menu-mobile"
          onClick={() => setDrawerOpen(true)}
          aria-label="Buka menu navigasi"
          aria-expanded={drawerOpen}
          className="relative inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border-default text-ink-primary transition-colors hover:bg-surface-subtle lg:hidden"
        >
          <Menu className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
          {liveUnreadCount > 0 && (
            <span
              aria-label={`${liveUnreadCount} notifikasi belum dibaca`}
              className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-primary px-1 text-[10px] font-semibold tabular-nums text-white"
            >
              {liveUnreadCount > 9 ? '9+' : liveUnreadCount}
            </span>
          )}
        </button>
      </div>

      {/* Native <dialog> navigation drawer untuk layar seluler */}
      <dialog
        ref={drawerRef}
        aria-label="Menu navigasi seluler"
        onClose={() => setDrawerOpen(false)}
        onClick={(e) => {
          if (e.target === drawerRef.current) setDrawerOpen(false);
        }}
        className="m-0 ml-auto h-svh max-h-none w-[min(20rem,85vw)] max-w-none border-l border-border-default bg-surface p-0 text-ink-primary"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-border-default px-5 py-4">
            <span className="text-sm font-semibold text-ink-primary">Menu navigasi</span>
            <button
              type="button"
              autoFocus
              onClick={() => setDrawerOpen(false)}
              aria-label="Tutup menu navigasi"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink-secondary hover:bg-surface-subtle"
            >
              <X className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4">
            {isAuthenticated && user && (
              <div className="mb-4 rounded-xl border border-border-default bg-surface-subtle px-3.5 py-3">
                <p className="text-sm font-medium text-ink-primary">{user.nama}</p>
                <p className="text-xs text-ink-secondary">{user.email}</p>
              </div>
            )}

            <ul className="space-y-1">
              {navItems.map((item) => {
                const active = isActiveLink(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setDrawerOpen(false)}
                      className={[
                        'flex min-h-11 items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors',
                        active
                          ? 'bg-brand-primary-soft text-brand-ink'
                          : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary',
                      ].join(' ')}
                    >
                      <span>{item.label}</span>
                      {item.href === '/notifikasi' && liveUnreadCount > 0 && (
                        <span className="rounded-md bg-brand-primary px-1.5 py-0.5 text-xs tabular-nums text-white">
                          {liveUnreadCount}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
              {isAuthenticated && user?.peran !== 'admin' && (
                <li>
                  <Link
                    href="/laporan"
                    onClick={() => setDrawerOpen(false)}
                    className={[
                      'flex min-h-11 items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors',
                      isActiveLink('/laporan')
                        ? 'bg-brand-primary-soft text-brand-ink'
                        : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary',
                    ].join(' ')}
                  >
                    <span>Laporan Saya</span>
                  </Link>
                </li>
              )}
            </ul>
          </div>

          <div className="border-t border-border-default p-4">
            {!isAuthenticated ? (
              <Link
                href="/masuk"
                onClick={() => setDrawerOpen(false)}
                className="flex min-h-11 w-full items-center justify-center rounded-lg bg-brand-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-primary-hover"
              >
                Masuk / Daftar
              </Link>
            ) : (
              <div className="flex flex-col gap-2">
                <Link
                  href="/akun"
                  onClick={() => setDrawerOpen(false)}
                  className="flex min-h-11 w-full items-center justify-center rounded-lg border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium text-ink-primary hover:bg-surface-subtle"
                >
                  {user?.peran === 'admin' ? 'Akun Admin' : 'Akun Saya'}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-status-danger-border bg-status-danger-bg px-4 py-2.5 text-sm font-medium text-status-danger-text"
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  <span>Keluar</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </dialog>
    </header>
  );
}
