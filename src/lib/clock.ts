/**
 * Horloge injectable (CRITERES §3) : aucun service n'appelle `new Date()` directement,
 * afin que les tests fixent l'instant courant. Stockage en UTC, calculs de jour dans
 * le fuseau du profil (BR-112).
 */
export interface Clock {
  now(): Date;
}

export const systemClock: Clock = { now: () => new Date() };

export function fixedClock(iso: string): Clock {
  const instant = new Date(iso);
  if (Number.isNaN(instant.getTime())) {
    throw new Error(`Instant invalide : ${iso}`);
  }
  return { now: () => new Date(instant) };
}

export const DEFAULT_TIMEZONE = 'Africa/Conakry';
