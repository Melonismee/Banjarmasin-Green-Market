import { Suspense } from 'react';
import SellerDashboardView from '@/components/features/seller/SellerDashboardView';
import { Skeleton } from '@/components/ui/Feedback';

export const metadata = {
  title: 'Dasbor Penjual — Banjarmasin Green Market',
};

export default function SellerDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-8 w-56" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
          </div>
          <Skeleton className="h-44 w-full rounded-xl" />
        </div>
      }
    >
      <SellerDashboardView />
    </Suspense>
  );
}
