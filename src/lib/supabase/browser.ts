'use client';

import { createBrowserClient } from '@supabase/ssr';

/** Client navigateur (clé anon, protégée par RLS). Aucun jeton dans localStorage : cookies. */
export function createSupabaseBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '',
  );
}
