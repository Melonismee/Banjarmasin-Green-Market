import Link from 'next/link';
import { Leaf } from 'lucide-react';

export default function NotFound() {
  return (
    <main
      id="konten-utama"
      className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center"
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-border-default bg-surface text-brand-primary">
        <Leaf className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
      </div>
      <h1 className="text-2xl font-semibold text-ink-primary">Halaman tidak ditemukan</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
        Tautan yang Anda buka tidak tersedia atau produk sudah dinonaktifkan oleh penjual.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-primary px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-primary-hover"
        >
          Kembali ke katalog
        </Link>
        <Link
          href="/panduan"
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border-strong bg-surface px-5 py-2.5 text-sm font-medium text-ink-primary transition-colors hover:bg-surface-subtle"
        >
          Lihat panduan
        </Link>
      </div>
    </main>
  );
}
