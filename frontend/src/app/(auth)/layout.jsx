import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';

export default function AuthLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main
        id="konten-utama"
        className="mx-auto flex w-full max-w-[1296px] flex-1 items-start justify-center px-4 py-10 sm:px-6 lg:px-8"
      >
        <div className="w-full max-w-[480px]">{children}</div>
      </main>
      <Footer />
    </div>
  );
}
