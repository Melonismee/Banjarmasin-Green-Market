'use client';

import { useState } from 'react';
import { resolveMediaUrl } from '@/lib/format';

export default function ProductGallery({ fotos = [], productName = 'Produk organik' }) {
  const normalized = fotos.length
    ? [...fotos].sort((a, b) => Number(b.foto_utama) - Number(a.foto_utama) || (a.urutan || 0) - (b.urutan || 0))
    : [{ id_foto: 0, url_foto: '/images/placeholder-product.svg', foto_utama: true }];

  const [activeIndex, setActiveIndex] = useState(0);
  const current = normalized[activeIndex] || normalized[0];

  return (
    <div className="space-y-3">
      <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-border-default bg-surface-subtle">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={resolveMediaUrl(current.url_foto)}
          alt={productName}
          className="h-full w-full object-cover"
        />
      </div>

      {normalized.length > 1 && (
        <div className="flex flex-wrap gap-2.5" role="list" aria-label="Galeri foto produk">
          {normalized.map((foto, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={foto.id_foto ?? idx}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Lihat foto ${idx + 1} dari ${productName}`}
                aria-pressed={isSelected}
                className={[
                  'h-16 w-22 overflow-hidden rounded-lg border bg-surface-subtle transition-colors',
                  isSelected
                    ? 'border-brand-primary ring-2 ring-brand-primary/30'
                    : 'border-border-default opacity-80 hover:opacity-100',
                ].join(' ')}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolveMediaUrl(foto.url_foto)}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
