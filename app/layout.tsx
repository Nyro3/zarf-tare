import type { Metadata, Viewport } from 'next';
import { Cairo } from 'next/font/google';
import './globals.css';
import { ToastProvider } from '@/components/ui';
import SwRegister from '@/components/SwRegister';

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['400', '600', '800'],
  variable: '--font-cairo',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'ظرف طارئ — مؤسسة أصدقاء الملائكة',
  description: 'خدمة استعارة الأجهزة الطبية — مؤسسة أصدقاء الملائكة',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icons/icon-192.png', apple: '/icons/icon-192.png' },
  appleWebApp: { capable: true, title: 'ظرف طارئ', statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  themeColor: '#5BC2FA',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className={cairo.variable}>
        <ToastProvider>
          <SwRegister />
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}
