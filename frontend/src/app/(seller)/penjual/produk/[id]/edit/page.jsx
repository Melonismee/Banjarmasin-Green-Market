import { Suspense } from 'react';
import AuthGuard from '@/components/layout/AuthGuard';
import ProductForm from '@/components/features/seller/ProductForm';
import { Skeleton } from '@/components/ui/Feedback';

export const metadata = {
  title: 'Edit Produk — Banjarmasin Green Market',
};

export default async function EditProductPage({ params }) {
  const { id } = await params;
  return (
    <AuthGuard allowedRoles={['penjual']} requireVerifiedSeller>
      <Suspense
        fallback={
          <div className="mx-auto max-w-4xl space-y-6">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
        }
      >
        <ProductForm mode="edit" productId={id} />
      </Suspense>
    </AuthGuard>
  );
}
