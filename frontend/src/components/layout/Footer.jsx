import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-border-default bg-surface">
      <div className="mx-auto flex max-w-[1296px] flex-col gap-4 px-4 py-8 text-sm text-ink-secondary sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div>
          <p className="font-medium text-ink-primary">Banjarmasin Green Market</p>
          <p className="mt-0.5 text-xs text-ink-muted">
            Pasar digital produk olahan limbah organik untuk Bank Sampah, KSM, dan UMKM Kota Banjarmasin.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <Link href="/" className="transition-colors hover:text-brand-ink">
            Beranda
          </Link>
          <Link href="/katalog" className="transition-colors hover:text-brand-ink">
            Katalog
          </Link>
          <Link href="/panduan" className="transition-colors hover:text-brand-ink">
            Panduan Penggunaan
          </Link>
          <Link href="/penjual/verifikasi" className="transition-colors hover:text-brand-ink">
            Daftar Mitra Penjual
          </Link>
          <span className="text-ink-muted">Peta oleh OpenStreetMap</span>
        </div>
      </div>
    </footer>
  );
}
