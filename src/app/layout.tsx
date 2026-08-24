import type { Metadata, Viewport } from 'next';
import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import InstallPrompt from '@/components/InstallPrompt';
import SWRegister from '@/components/SWRegister';
import { MeProvider } from '@/lib/me-context';
import { ToastProvider } from '@/components/ui/toast';

export const metadata: Metadata = {
  title: {
    default: 'Lost & Found Network',
    template: '%s | Lost & Found Network',
  },
  description:
    'Privacy-first community platform to report and discover lost & found items near you.',
  manifest: '/manifest.webmanifest',
};

export const viewport: Viewport = {
  themeColor: '#0d9488',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-2 focus:underline"
        >
          Skip to content
        </a>
        <MeProvider>
          <ToastProvider>
            <Header />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <Footer />
            <InstallPrompt />
            <SWRegister />
          </ToastProvider>
        </MeProvider>
      </body>
    </html>
  );
}
