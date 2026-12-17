import { Suspense } from 'react';
import AdminModerationView from '@/components/features/admin/AdminModerationView';
import { Skeleton } from '@/components/ui/Feedback';

export const metadata = {
  title: 'Verifikasi dan Moderasi Admin',
};

export default function AdminModerationPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[480px] w-full rounded-xl" />}>
      <AdminModerationView />
    </Suspense>
  );
}
