import type { NextConfig } from 'next';

// En-têtes de sécurité statiques (SECURITY §5.3). La Content-Security-Policy, qui porte un nonce
// par requête, est posée par le middleware (src/middleware.ts).
// HSTS n'a de sens qu'en HTTPS : servi sur http://localhost, WebKit l'applique quand même et
// réécrit les ressources en https://localhost, ce qui casse l'application en local et en CI.
const isHttps = (process.env.NEXT_PUBLIC_APP_URL ?? '').startsWith('https://');
const securityHeaders = [
  ...(isHttps
    ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }]
    : []),
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=()' },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    serverActions: {
      // Notes Tiptap jusqu'à 1 Mo de JSON + Markdown (API_SPECIFICATION §1).
      bodySizeLimit: '2mb',
    },
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
