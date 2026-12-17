'use client';

import Link from 'next/link';
import { MapPin, ShieldCheck, Star } from 'lucide-react';
import { formatAngka, formatRupiah, resolveMediaUrl } from '@/lib/format';

export default function ProductCard({ product }) {
  const imageSrc = resolveMediaUrl(product.foto_utama || product.fotos?.[0]?.url_foto);

  return (
    <Link
      href={`/produk/${product.id_produk}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-border-default bg-surface transition-[transform,border-color] duration-150 hover:-translate-y-0.5 hover:border-border-strong focus-visible:outline-2"
    >
      <div className="aspect-[4/3] w-full overflow-hidden border-b border-border-default bg-surface-subtle">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageSrc}
          alt={product.nama_produk}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
        />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
          <span>{product.kategori?.nama_kategori || 'Produk organik'}</span>
          <span className="tabular-nums">
            Stok {formatAngka(product.stok)} {product.satuan}
          </span>
        </div>

        <h3 className="mt-1.5 line-clamp-2 text-[15px] font-medium leading-snug text-ink-primary group-hover:text-brand-ink">
          {product.nama_produk}
        </h3>

        <p className="mt-2 text-base font-semibold tabular-nums text-ink-primary">
          {formatRupiah(product.harga)}{' '}
          <span className="text-xs font-normal text-ink-secondary">/ {product.satuan}</span>
        </p>

        <div className="mt-auto space-y-1.5 pt-3 text-xs text-ink-secondary">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
              <span className="truncate">{product.kecamatan}</span>
            </span>
            {product.jumlah_ulasan > 0 && (
              <span className="inline-flex shrink-0 items-center gap-1 tabular-nums text-ink-primary">
                <Star className="h-3.5 w-3.5 fill-status-warning-text text-status-warning-text" strokeWidth={1.5} aria-hidden="true" />
                <span>{product.rating_rata_rata}</span>
                <span className="text-ink-muted">({product.jumlah_ulasan})</span>
              </span>
            )}
          </div>

          <p className="flex items-center gap-1.5 border-t border-border-default pt-2 text-brand-ink">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="truncate font-medium">
              {product.penjual?.nama_usaha || 'Mitra Penjual'}
            </span>
          </p>
        </div>
      </div>
    </Link>
  );
}
