import { AuthProvider } from '@/components/auth/AuthProvider';
import { ToastContainer } from '@/components/states/UIStates';
import { SkipToContent } from '@/lib/accessibility';
import { Inter, Outfit } from 'next/font/google';
import './globals.css';

import { ConsoleSilencer } from '@/components/utils/ConsoleSilencer';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const outfit = Outfit({ subsets: ['latin'], variable: '--font-outfit' });

export const metadata = {
  title: 'UM Delivery',
  description: 'University of Malaya Campus Delivery System',
};

import { Toaster } from '@/components/ui/toaster';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${outfit.variable}`} suppressHydrationWarning>
      <body className="font-sans antialiased" suppressHydrationWarning>
        <ConsoleSilencer />
        <SkipToContent />
        <AuthProvider>
          {children}
          <ToastContainer />
          <Toaster />
        </AuthProvider>
      </body>
    </html>
  );
}

