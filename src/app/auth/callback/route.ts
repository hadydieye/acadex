import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { safeNextPath } from '@/modules/auth';

/**
 * CAM-12 : échange le code des liens Supabase (réinitialisation) contre une session,
 * puis redirige vers une destination interne.
 */
const ALLOWED_AUTH_TARGETS = new Set(['/login/update-password']);

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get('code');
  const rawNext = searchParams.get('next');
  const next = rawNext && ALLOWED_AUTH_TARGETS.has(rawNext) ? rawNext : safeNextPath(rawNext);

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(next, origin));
    }
  }
  const failure = new URL('/login/reset', origin);
  failure.searchParams.set('expired', '1');
  return NextResponse.redirect(failure);
}
