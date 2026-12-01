/** Classement des routes pour le middleware (SECURITY §2, NFR-SEC-001). */
export const PUBLIC_PAGE_PREFIXES = ['/login', '/auth/callback'] as const;

/** Routes système authentifiées par secret, pas par session (ADR-014). */
export const SYSTEM_API_PREFIXES = ['/api/cron/', '/api/webhooks/'] as const;

export const PUBLIC_API_PATHS = ['/api/health'] as const;

export const FORBIDDEN_PATH = '/acces-refuse';

function matches(pathname: string, prefix: string): boolean {
  return prefix.endsWith('/')
    ? pathname.startsWith(prefix)
    : pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export type RouteKind =
  'public-page' | 'public-api' | 'system-api' | 'forbidden-page' | 'protected';

export function classifyRoute(pathname: string): RouteKind {
  if (PUBLIC_API_PATHS.some((p) => pathname === p)) return 'public-api';
  if (SYSTEM_API_PREFIXES.some((p) => matches(pathname, p))) return 'system-api';
  if (pathname === FORBIDDEN_PATH) return 'forbidden-page';
  if (PUBLIC_PAGE_PREFIXES.some((p) => matches(pathname, p))) return 'public-page';
  return 'protected';
}
