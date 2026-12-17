import Link from 'next/link';
import { ShieldCheck, MapPin, Sprout } from 'lucide-react';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import { createInitialMockDb } from '@/mocks/mock-store';
import { formatRupiah } from '@/lib/format';

export default function HomePage() {
  const db = createInitialMockDb();
  const produkTayang = db.produk.filter((p) => p.status_tayang === 'tayang');

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-border-default bg-surface p-6 sm:p-8">
        <div className="max-w-2xl">
          <Badge tone="success" dot>
            Pasar Produk Olahan Limbah Organik Kota Banjarmasin
          </Badge>
          <h1 className="mt-3 text-2xl font-semibold text-ink-primary sm:text-[28px]">
            Katalog produk olahan kompos, pupuk cair, dan pakan maggot
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
            Seluruh penjual melalui verifikasi identitas dan setiap produk diperiksa kelengkapan informasi mutu serta
            foto aslinya sebelum tayang.
          </p>
        </div>
      </section>

      <section aria-labelledby="heading-katalog-awal">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 id="heading-katalog-awal" className="text-lg font-semibold text-ink-primary">
            Produk terverifikasi ({produkTayang.length})
          </h2>
          <span className="text-xs text-ink-muted">Fondasi Fase 0 aktif — fitur pencarian & filter penuh masuk Fase 1</span>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {produkTayang.map((produk) => {
            const penjual = db.pengguna.find((u) => u.profil_penjual?.id_penjual === produk.id_penjual)?.profil_penjual;
            return (
              <Card
                key={produk.id_produk}
                padding="none"
                className="group overflow-hidden transition-[transform,border-color] duration-150 hover:-translate-y-0.5 hover:border-border-strong"
              >
                <div className="aspect-[4/3] overflow-hidden border-b border-border-default bg-surface-subtle">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={produk.fotos[0]?.url_foto || '/images/placeholder-product.svg'}
                    alt={produk.nama_produk}
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                  />
                </div>
                <div className="p-4">
                  <h3 className="line-clamp-2 text-base font-medium text-ink-primary">{produk.nama_produk}</h3>
                  <p className="mt-1.5 text-base font-semibold tabular-nums text-ink-primary">
                    {formatRupiah(produk.harga)}{' '}
                    <span className="text-xs font-normal text-ink-secondary">/ {produk.satuan}</span>
                  </p>
                  <div className="mt-3 space-y-1 text-xs text-ink-secondary">
                    <p className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
                      <span>{produk.kecamatan}</span>
                    </p>
                    <p className="flex items-center gap-1.5 text-brand-ink">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      <span className="truncate">{penjual?.nama_usaha || 'Mitra Penjual'} · Terverifikasi</span>
                    </p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-default bg-earth-soft px-4 py-3 text-sm text-ink-primary">
          <span className="inline-flex items-center gap-2">
            <Sprout className="h-4 w-4 text-earth-soil" strokeWidth={1.75} aria-hidden="true" />
            <span>Punya bank sampah, KSM, atau UMKM pengolah limbah organik di Banjarmasin?</span>
          </span>
          <Link
            href="/penjual/verifikasi"
            className="text-sm font-medium text-brand-ink underline-offset-4 hover:underline"
          >
            Ajukan sebagai mitra penjual
          </Link>
        </div>
      </section>
    </div>
  );
}
