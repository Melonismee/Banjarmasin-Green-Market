import AuthGuard from '@/components/layout/AuthGuard';
import ProductForm from '@/components/features/seller/ProductForm';

export const metadata = {
  title: 'Edit Produk',
};

export default async function EditProductPage({ params }) {
  const { id } = await params;
  return (
    <AuthGuard allowedRoles={['penjual']} requireVerifiedSeller>
      <ProductForm mode="edit" productId={id} />
    </AuthGuard>
  );
}
