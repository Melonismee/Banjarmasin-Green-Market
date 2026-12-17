import { Suspense } from 'react';
import AuthGuard from '@/components/layout/AuthGuard';
import SellerProductsView from '@/components/features/seller/SellerProductsView';
import { Skeleton } from '@/components/ui/Feedback';

export const metadata = {
  title: 'Produk Saya',
};

export default function SellerProductsPage() {
  return (
    <AuthGuard allowedRoles={['penjual']} requireVerifiedSeller>
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
        <SellerProductsView />
      </Suspense>
    </AuthGuard>
  );
}
