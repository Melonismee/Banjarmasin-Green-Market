import { Suspense } from 'react';
import CatalogView from '@/components/features/catalog/CatalogView';
import { Skeleton } from '@/components/ui/Feedback';

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-11 w-full" />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-72 w-full rounded-xl" />
            ))}
          </div>
        </div>
      }
    >
      <CatalogView />
    </Suspense>
  );
}
