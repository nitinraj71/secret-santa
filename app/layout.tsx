import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Geist, Geist_Mono, Mountains_of_Christmas } from 'next/font/google';
import './globals.css';
import { AmplifyProvider } from '@/components/AmplifyProvider';
import { FestiveProvider } from '@/components/FestiveProvider';
import { FestiveEffectsLayer } from '@/components/effects/FestiveEffectsLayer';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

const festiveDisplay = Mountains_of_Christmas({
  weight: ['400', '700'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-display',
});

export const metadata: Metadata = {
  title: 'Secret Santa, Sorted',
  description: 'Organize your gift exchange with private wishlists and smart exclusions.',
};

const themeInitScript = `
try {
  var raw = localStorage.getItem('santa-prefs');
  var parsed = raw ? JSON.parse(raw) : null;
  var t = parsed && parsed.theme;
  if (t !== 'santa' && t !== 'black' && t !== 'white') {
    t = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'black' : 'santa';
  }
  document.documentElement.dataset.theme = t;
} catch (e) {}
`;

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      data-theme="santa"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${festiveDisplay.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col bg-bg text-text font-sans">
        <FestiveProvider>
          <Suspense fallback={null}>
            <FestiveEffectsLayer />
          </Suspense>
          <AmplifyProvider>{children}</AmplifyProvider>
        </FestiveProvider>
      </body>
    </html>
  );
}
