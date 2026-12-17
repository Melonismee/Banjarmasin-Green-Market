import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import AuthGuard from '@/components/layout/AuthGuard';

export default function MemberLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main id="konten-utama" className="mx-auto w-full max-w-[1296px] flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <AuthGuard>{children}</AuthGuard>
      </main>
      <Footer />
    </div>
  );
}
