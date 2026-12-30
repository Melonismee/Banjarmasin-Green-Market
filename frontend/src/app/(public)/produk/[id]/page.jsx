import { Suspense } from 'react';
import ProductDetailView from '@/components/features/catalog/ProductDetailView';
import { Skeleton } from '@/components/ui/Feedback';

export const metadata = {
  title: 'Detail Produk — Banjarmasin Green Market',
};

export default async function ProductDetailPage({ params }) {
  const { id } = await params;
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-4 w-56" />
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.1fr_0.9fr]">
            <Skeleton className="aspect-[4/3] w-full rounded-xl" />
            <div className="space-y-4">
              <Skeleton className="h-8 w-4/5" />
              <Skeleton className="h-7 w-40" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          </div>
        </div>
      }
    >
      <ProductDetailView productId={id} />
    </Suspense>
  );
}
