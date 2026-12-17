'use client';

import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/ui/Feedback';

export const LeafletMapView = dynamic(() => import('@/components/map/LeafletMapViewClient'), {
  ssr: false,
  loading: () => <Skeleton className="h-64 w-full rounded-xl" />,
});

export const LeafletMapPicker = dynamic(() => import('@/components/map/LeafletMapPickerClient'), {
  ssr: false,
  loading: () => <Skeleton className="h-64 w-full rounded-xl" />,
});
