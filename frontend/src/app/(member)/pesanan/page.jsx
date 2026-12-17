import { Suspense } from 'react';
import BuyerOrdersView from '@/components/features/orders/BuyerOrdersView';
import { Skeleton } from '@/components/ui/Feedback';

export const metadata = {
  title: 'Pesanan Saya — Banjarmasin Green Market',
};

export default function BuyerOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-36 w-full rounded-xl" />
          <Skeleton className="h-36 w-full rounded-xl" />
        </div>
      }
    >
      <BuyerOrdersView />
    </Suspense>
  );
}
