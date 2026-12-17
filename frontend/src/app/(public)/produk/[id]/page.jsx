import ProductDetailView from '@/components/features/catalog/ProductDetailView';

export const metadata = {
  title: 'Detail Produk',
};

export default async function ProductDetailPage({ params }) {
  const { id } = await params;
  return <ProductDetailView productId={id} />;
}
