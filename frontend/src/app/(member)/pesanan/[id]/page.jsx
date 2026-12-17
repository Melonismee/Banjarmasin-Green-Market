import OrderDetailView from '@/components/features/orders/OrderDetailView';

export const metadata = {
  title: 'Detail Pesanan — Banjarmasin Green Market',
};

export default async function OrderDetailPage({ params }) {
  const { id } = await params;
  return <OrderDetailView orderId={id} />;
}
