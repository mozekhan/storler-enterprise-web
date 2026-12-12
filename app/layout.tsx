import './globals.css';
import { AuthProvider } from '@/lib/AuthContext';
import { BusinessProvider } from '@/lib/BusinessContext';
import { StoreProvider } from '@/lib/StoreContext';

export const metadata = {
  title: 'Storler — Enterprise',
  description: 'Enterprise business management dashboard',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/storler-brand-assets/png/favicon.ico' },
      { url: '/storler-brand-assets/png/storler-icon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/storler-brand-assets/png/storler-icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/storler-brand-assets/png/storler-icon-180.png', sizes: '180x180', type: 'image/png' }],
    shortcut: '/storler-brand-assets/png/favicon.ico',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <BusinessProvider>
            <StoreProvider>{children}</StoreProvider>
          </BusinessProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
