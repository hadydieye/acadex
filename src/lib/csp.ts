/**
 * Content-Security-Policy avec nonce par requête (SECURITY §5.3, NFR-SEC-009).
 * Pas de `unsafe-eval` en production ; styles inline autorisés (Radix, next/font).
 */
export function buildCsp(options: { nonce: string; supabaseUrl: string; isDev: boolean }): string {
  const { nonce, supabaseUrl, isDev } = options;
  const supabase = supabaseUrl.replace(/\/$/, '');
  const supabaseWs = supabase.replace(/^http/, 'ws');
  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    'script-src': [
      "'self'",
      `'nonce-${nonce}'`,
      "'strict-dynamic'",
      ...(isDev ? ["'unsafe-eval'"] : []),
    ],
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'data:', 'blob:', supabase],
    'font-src': ["'self'"],
    'connect-src': ["'self'", supabase, supabaseWs],
    'worker-src': ["'self'", 'blob:'],
    'frame-src': ["'none'"],
    'frame-ancestors': ["'none'"],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
  };
  const policy = Object.entries(directives).map(([k, v]) => `${k} ${v.join(' ')}`);
  if (!isDev) policy.push('upgrade-insecure-requests');
  return policy.join('; ');
}
