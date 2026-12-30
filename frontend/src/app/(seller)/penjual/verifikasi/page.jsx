import { Suspense } from 'react';
import SellerVerificationView from '@/components/features/seller/SellerVerificationView';
import { Skeleton } from '@/components/ui/Feedback';

export const metadata = {
  title: 'Pendaftaran & Verifikasi Penjual — Banjarmasin Green Market',
};

export default function SellerVerificationPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-8 w-72" />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_0.95fr]">
            <Skeleton className="h-96 w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
        </div>
      }
    >
      <SellerVerificationView />
    </Suspense>
  );
}
