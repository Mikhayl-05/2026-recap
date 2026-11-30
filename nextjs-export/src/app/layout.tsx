import type { Metadata } from 'next';
import { Cormorant_Garamond, JetBrains_Mono, Manrope } from 'next/font/google';
import './globals.css';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-serif',
});

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://recap.mikhayl.my.id'),
  title: 'THE YEAR I LIVED · 2026 — A year of becoming.',
  description:
    'Arsip digital personal, kalender naratif 365 hari, dan jurnal dokumenter perjalanan hidup tahun 2026.',
  alternates: {
    canonical: 'https://recap.mikhayl.my.id/',
  },
  icons: {
    icon: '/favicon.svg',
    apple: '/favicon.svg',
  },
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    url: 'https://recap.mikhayl.my.id/',
    siteName: 'THE YEAR I LIVED · 2026',
    title: 'THE YEAR I LIVED · 2026 — A year of becoming.',
    description:
      'Arsip digital personal, kalender naratif 365 hari, dan jurnal dokumenter perjalanan hidup tahun 2026.',
    images: [
      {
        url: 'https://recap.mikhayl.my.id/og-preview.png',
        width: 1200,
        height: 630,
        alt: 'THE YEAR I LIVED · 2026 — A year of becoming.',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'THE YEAR I LIVED · 2026 — A year of becoming.',
    description:
      'Arsip digital personal, kalender naratif 365 hari, dan jurnal dokumenter perjalanan hidup tahun 2026.',
    images: ['https://recap.mikhayl.my.id/og-preview.png'],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${cormorant.variable} ${manrope.variable} ${jetbrainsMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
