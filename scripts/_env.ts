/** Chargement des variables pour les scripts (fichier .env.local facultatif). */
export function loadScriptEnv(): void {
  try {
    process.loadEnvFile('.env.local');
  } catch {
    // Variables fournies par l'environnement (CI).
  }
}

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    console.error(`Variable d'environnement manquante : ${name}`);
    process.exit(1);
  }
  return value;
}
