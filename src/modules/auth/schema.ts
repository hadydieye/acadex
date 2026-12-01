import { z } from 'zod';

/** Schémas partagés client/serveur du socle d'authentification (M00, API_SPECIFICATION §2.8). */
export const PASSWORD_MIN_LENGTH = 12; // H-02

export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "L'adresse e-mail est requise.")
    .email('Adresse e-mail invalide.'),
  password: z.string().min(1, 'Le mot de passe est requis.'),
  next: z.string().optional(),
});
export type SignInInput = z.infer<typeof signInSchema>;

export const passwordResetRequestSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "L'adresse e-mail est requise.")
    .email('Adresse e-mail invalide.'),
});
export type PasswordResetRequestInput = z.infer<typeof passwordResetRequestSchema>;

export const newPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(PASSWORD_MIN_LENGTH, `${PASSWORD_MIN_LENGTH} caractères minimum.`)
      .max(72, '72 caractères maximum.'),
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Les deux mots de passe ne correspondent pas.',
  });
export type NewPasswordInput = z.infer<typeof newPasswordSchema>;
