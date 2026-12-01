import { z } from 'zod';

/**
 * Validation des variables d'environnement (ENVIRONMENT_VARIABLES.md).
 * Les variables serveur ne sont lues que côté serveur ; les variables publiques sont
 * référencées littéralement pour que Next.js puisse les intégrer au bundle client.
 */
const publicSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
});

const serverSchema = publicSchema.extend({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  DATABASE_URL: z.string().min(1),
  OWNER_USER_ID: z.string().uuid(),
  CRON_SECRET: z.string().min(32),
  WORKER_WEBHOOK_SECRET: z.string().min(32),
  PYTHON_WORKER_URL: z.string().url().optional(),
  PYTHON_WORKER_ACCESS_TOKEN: z.string().optional(),
  STORAGE_QUOTA_BYTES: z.coerce.number().int().positive().default(996_147_200),
});

export type PublicEnv = z.infer<typeof publicSchema>;
export type ServerEnv = z.infer<typeof serverSchema>;

function format(error: z.ZodError): string {
  return error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
}

export function getPublicEnv(): PublicEnv {
  const parsed = publicSchema.safeParse({
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
  if (!parsed.success) {
    throw new Error(`Variables d'environnement publiques invalides — ${format(parsed.error)}`);
  }
  return parsed.data;
}

let cachedServerEnv: ServerEnv | undefined;

export function getServerEnv(): ServerEnv {
  if (cachedServerEnv) return cachedServerEnv;
  const parsed = serverSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(`Variables d'environnement serveur invalides — ${format(parsed.error)}`);
  }
  cachedServerEnv = parsed.data;
  return cachedServerEnv;
}
