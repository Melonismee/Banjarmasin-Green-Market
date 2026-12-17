import { Suspense } from 'react';
import RegisterForm from '@/components/features/auth/RegisterForm';
import { Skeleton } from '@/components/ui/Feedback';

export const metadata = {
  title: 'Daftar Akun',
};

export default function DaftarPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[520px] w-full rounded-xl" />}>
      <RegisterForm />
    </Suspense>
  );
}
