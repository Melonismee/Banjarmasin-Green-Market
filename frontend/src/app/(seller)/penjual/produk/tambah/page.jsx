import AuthGuard from '@/components/layout/AuthGuard';
import ProductForm from '@/components/features/seller/ProductForm';

export const metadata = {
  title: 'Tambah Produk',
};

export default function AddProductPage() {
  return (
    <AuthGuard allowedRoles={['penjual']} requireVerifiedSeller>
      <ProductForm mode="create" />
    </AuthGuard>
  );
}
