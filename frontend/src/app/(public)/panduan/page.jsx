import { Suspense } from 'react';
import GuideView from '@/components/features/guide/GuideView';
import { Skeleton } from '@/components/ui/Feedback';

export const metadata = {
  title: 'Panduan Penggunaan — Banjarmasin Green Market',
  description:
    'Panduan visual dan tur highlight interaktif untuk pembeli serta mitra penjual produk olahan limbah organik di Kota Banjarmasin.',
};

export default function PanduanPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-8 w-56" />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[248px_minmax(0,1fr)]">
            <Skeleton className="h-48 w-full rounded-xl" />
            <Skeleton className="h-80 w-full rounded-xl" />
          </div>
        </div>
      }
    >
      <GuideView />
    </Suspense>
  );
}
