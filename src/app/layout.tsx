import { SyncProvider } from '@/lib/sync';
import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import Header from './header';
import Opened from './opened';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'CR Assistant',
  description: 'Scout opponents and learn from your Clash Royale matches',
  // when added to the iOS home screen: full screen, with this name under the icon
  // (the icons themselves are src/app/icon.png and src/app/apple-icon.png)
  appleWebApp: { capable: true, title: 'CR Assistant', statusBarStyle: 'black' },
};

export const viewport: Viewport = {
  themeColor: '#0a0e1a',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <SyncProvider>
          <Header />
          <main className="mx-auto max-w-6xl px-4 py-6 sm:py-8">{children}</main>
        </SyncProvider>
        <Opened />
      </body>
    </html>
  );
}
