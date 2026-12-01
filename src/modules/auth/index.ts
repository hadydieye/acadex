// API publique du module auth (socle M00).
export { safeNextPath } from './next-path';
export { classifyRoute, FORBIDDEN_PATH } from './routes';
export {
  newPasswordSchema,
  passwordResetRequestSchema,
  signInSchema,
  PASSWORD_MIN_LENGTH,
  type NewPasswordInput,
  type PasswordResetRequestInput,
  type SignInInput,
} from './schema';
