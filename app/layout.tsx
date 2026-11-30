import './globals.css';
import { AuthProvider } from '@/lib/AuthContext';
import { BusinessProvider } from '@/lib/BusinessContext';
import { StoreProvider } from '@/lib/StoreContext';

export const metadata = {
  title: 'Storler — Enterprise',
  description: 'Enterprise business management dashboard',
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
