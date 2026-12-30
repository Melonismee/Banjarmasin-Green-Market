import { Suspense } from 'react';
import OrderDetailView from '@/components/features/orders/OrderDetailView';
import { Skeleton } from '@/components/ui/Feedback';

export const metadata = {
  title: 'Detail Pesanan — Banjarmasin Green Market',
};

export default async function OrderDetailPage({ params }) {
  const { id } = await params;

  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.35fr_0.85fr]">
            <Skeleton className="h-72 w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
        </div>
      }
    >
      <OrderDetailView orderId={id} />
    </Suspense>
  );
}
