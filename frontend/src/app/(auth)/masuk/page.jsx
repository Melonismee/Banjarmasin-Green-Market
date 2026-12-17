import { Suspense } from 'react';
import LoginForm from '@/components/features/auth/LoginForm';
import { Skeleton } from '@/components/ui/Feedback';

export const metadata = {
  title: 'Masuk Akun',
};

export default function MasukPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[460px] w-full rounded-xl" />}>
      <LoginForm />
    </Suspense>
  );
}
