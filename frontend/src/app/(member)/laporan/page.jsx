import { Suspense } from 'react';
import ReportsView from '@/components/features/reports/ReportsView';
import { Skeleton } from '@/components/ui/Feedback';

export const metadata = {
  title: 'Laporan Ketidaksesuaian — Banjarmasin Green Market',
};

export default function ReportsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl space-y-6">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      }
    >
      <ReportsView />
    </Suspense>
  );
}
