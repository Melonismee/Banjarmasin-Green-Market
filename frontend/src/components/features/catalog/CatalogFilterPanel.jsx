'use client';

import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import { KECAMATAN_BANJARMASIN } from '@/lib/constants';

export default function CatalogFilterPanel({
  categories = [],
  draft,
  onChange,
  onApply,
  onReset,
  hasActiveFilters = false,
}) {
  const categoryOptions = categories.map((c) => ({
    value: String(c.id_kategori),
    label: c.nama_kategori,
  }));

  const handleSubmit = (e) => {
    e.preventDefault();
    onApply?.();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center justify-between border-b border-border-default pb-3">
        <h2 className="text-sm font-semibold text-ink-primary">Filter produk</h2>
        <button
          type="button"
          onClick={onReset}
          disabled={!hasActiveFilters}
          className="text-xs font-medium text-brand-ink transition-colors hover:underline disabled:cursor-not-allowed disabled:text-ink-muted disabled:no-underline"
        >
          Reset
        </button>
      </div>

      <Select
        label="Jenis produk"
        name="id_kategori"
        placeholder="Semua jenis"
        options={categoryOptions}
        value={draft.id_kategori}
        onChange={(e) => onChange({ ...draft, id_kategori: e.target.value })}
      />

      <Select
        label="Kecamatan"
        name="kecamatan"
        placeholder="Semua kecamatan"
        options={KECAMATAN_BANJARMASIN}
        value={draft.kecamatan}
        onChange={(e) => onChange({ ...draft, kecamatan: e.target.value })}
      />

      <fieldset className="space-y-2.5">
        <legend className="text-sm font-medium text-ink-primary">Rentang harga (Rp)</legend>
        <Input
          aria-label="Harga minimum dalam Rupiah"
          name="min_harga"
          type="text"
          inputMode="numeric"
          placeholder="Harga minimum"
          value={draft.min_harga}
          onChange={(e) => onChange({ ...draft, min_harga: e.target.value.replace(/[^\d]/g, '') })}
        />
        <Input
          aria-label="Harga maksimum dalam Rupiah"
          name="max_harga"
          type="text"
          inputMode="numeric"
          placeholder="Harga maksimum"
          value={draft.max_harga}
          onChange={(e) => onChange({ ...draft, max_harga: e.target.value.replace(/[^\d]/g, '') })}
        />
      </fieldset>

      <Button type="submit" variant="primary" fullWidth>
        Terapkan filter
      </Button>
    </form>
  );
}
