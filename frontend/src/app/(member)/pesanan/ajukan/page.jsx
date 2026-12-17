import { Suspense } from 'react';
import OrderRequestView from '@/components/features/orders/OrderRequestView';
import { Skeleton } from '@/components/ui/Feedback';

export const metadata = {
  title: 'Ajukan Pesanan — Banjarmasin Green Market',
};

export default function OrderRequestPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-8 w-56" />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_0.85fr]">
            <Skeleton className="h-80 w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
        </div>
      }
    >
      <OrderRequestView />
    </Suspense>
  );
}
