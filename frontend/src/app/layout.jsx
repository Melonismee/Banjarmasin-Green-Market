import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import 'leaflet/dist/leaflet.css';
import './globals.css';
import AppProviders from '@/components/providers/AppProviders';

export const metadata = {
  title: {
    default: 'Banjarmasin Green Market — Pasar Produk Olahan Limbah Organik',
    template: '%s | Banjarmasin Green Market',
  },
  description:
    'Platform marketplace multi-vendor yang mempertemukan bank sampah, KSM, dan UMKM pengolah limbah organik di Kota Banjarmasin dengan pembeli kompos, pupuk cair, dan pakan maggot.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-surface-page text-ink-primary antialiased">
        <a
          href="#konten-utama"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-brand-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
        >
          Lewati ke konten utama
        </a>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
