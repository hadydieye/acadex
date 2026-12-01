import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { buildCsp } from '@/lib/csp';
import { classifyRoute, FORBIDDEN_PATH } from '@/modules/auth/routes';

/**
 * Middleware (ARCHITECTURE §4.2, ADR-014) :
 * 1. pose la CSP avec nonce ;
 * 2. rafraîchit la session Supabase ;
 * 3. redirige vers /login sans session, vers l'écran 403 si l'utilisateur n'est pas le propriétaire.
 * Les routes système (cron, webhooks) s'authentifient par secret dans leur handler.
 */
export async function middleware(request: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
  const ownerId = process.env.OWNER_USER_ID;

  const nonce = btoa(crypto.randomUUID());
  const csp = buildCsp({
    nonce,
    supabaseUrl,
    isDev: process.env.NODE_ENV === 'development',
    isHttps: (process.env.NEXT_PUBLIC_APP_URL ?? '').startsWith('https://'),
  });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', csp);

  let response = NextResponse.next({ request: { headers: requestHeaders } });

  const kind = classifyRoute(request.nextUrl.pathname);
  if (kind === 'public-api' || kind === 'system-api') {
    response.headers.set('Content-Security-Policy', csp);
    return response;
  }

  const supabase = createServerClient(supabaseUrl, anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        for (const { name, value } of toSet) request.cookies.set(name, value);
        response = NextResponse.next({ request: { headers: requestHeaders } });
        for (const { name, value, options } of toSet) response.cookies.set(name, value, options);
      },
    },
  });

  // Ne rien insérer entre la création du client et getClaims (recommandation @supabase/ssr).
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub ?? null;
  const pathname = request.nextUrl.pathname;
  const isApi = pathname.startsWith('/api/');

  const redirectTo = (path: string) => {
    const redirect = NextResponse.redirect(new URL(path, request.url));
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    redirect.headers.set('Content-Security-Policy', csp);
    return redirect;
  };

  if (kind === 'protected') {
    if (!userId) {
      if (isApi) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
      const next = `${pathname}${request.nextUrl.search}`;
      return redirectTo(`/login?next=${encodeURIComponent(next)}`);
    }
    if (!ownerId || userId !== ownerId) {
      if (isApi) return NextResponse.json({ error: { code: 'FORBIDDEN' } }, { status: 403 });
      return redirectTo(FORBIDDEN_PATH);
    }
  }

  if (kind === 'public-page' && pathname === '/login' && userId && userId === ownerId) {
    return redirectTo('/');
  }

  response.headers.set('Content-Security-Policy', csp);
  return response;
}

export const config = {
  matcher: [
    // Tout sauf les fichiers statiques et images optimisées.
    '/((?!_next/static|_next/image|favicon.ico|icons/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
