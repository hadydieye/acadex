import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { getServerEnv } from '@/lib/env';

/**
 * Client `service_role` (ADR-014, SECURITY §3). Usages autorisés uniquement : suppression du
 * compte, purge Storage (AUTO-R13), lecture des fichiers pour l'export ZIP, provisionnement.
 */
export function createSupabaseAdminClient() {
  const env = getServerEnv();
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
