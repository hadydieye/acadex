import { z } from 'zod';

/** Fuseau IANA reconnu par le moteur JavaScript (CAM-11). */
export function isValidTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('fr', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** `updateProfile` (API_SPECIFICATION §2.7, CAM-11). */
export const updateProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Le nom compte au moins 2 caractères.')
    .max(120, 'Le nom compte au plus 120 caractères.'),
  university: z
    .string()
    .trim()
    .min(2, 'L’université compte au moins 2 caractères.')
    .max(120, 'L’université compte au plus 120 caractères.'),
  program: z
    .string()
    .trim()
    .min(2, 'La formation compte au moins 2 caractères.')
    .max(200, 'La formation compte au plus 200 caractères.'),
  timezone: z.string().refine(isValidTimezone, 'Fuseau horaire inconnu.'),
});
export type UpdateProfileInput = z.input<typeof updateProfileSchema>;
