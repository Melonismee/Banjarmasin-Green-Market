import { Suspense } from 'react';
import SellerOrdersView from '@/components/features/seller/SellerOrdersView';
import { Skeleton } from '@/components/ui/Feedback';

export const metadata = {
  title: 'Pesanan Masuk — Banjarmasin Green Market',
};

export default function SellerOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-8 w-56" />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
            <Skeleton className="h-96 w-full rounded-xl" />
            <Skeleton className="h-96 w-full rounded-xl" />
          </div>
        </div>
      }
    >
      <SellerOrdersView />
    </Suspense>
  );
}
