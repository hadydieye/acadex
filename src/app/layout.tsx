import type { Metadata, Viewport } from 'next';
import { Inter, Manrope } from 'next/font/google';
import { headers } from 'next/headers';
import type * as React from 'react';
import { Providers } from '@/components/layout/providers';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-inter',
  display: 'swap',
});
const manrope = Manrope({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-manrope',
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: 'ACADEX', template: '%s · ACADEX' },
  description: 'Espace de travail académique personnel, privé et intelligent.',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  // Exception documentée à NFR-UI-001 : la balise <meta name="theme-color"> n'accepte pas de
  // variable CSS ; valeurs identiques à --background (DESIGN_SYSTEM §2).
  themeColor: [
    // eslint-disable-next-line no-restricted-syntax
    { media: '(prefers-color-scheme: dark)', color: '#101010' },
    // eslint-disable-next-line no-restricted-syntax
    { media: '(prefers-color-scheme: light)', color: '#F7F5F0' },
  ],
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  return (
    <html lang="fr" className={`${inter.variable} ${manrope.variable}`} suppressHydrationWarning>
      <body>
        <a
          href="#contenu"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
        >
          Aller au contenu
        </a>
        <Providers nonce={nonce}>{children}</Providers>
      </body>
    </html>
  );
}
