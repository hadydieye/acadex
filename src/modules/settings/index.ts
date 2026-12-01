// API publique du module settings (M09).
export {
  getProfile,
  getProfileSummary,
  initialsOf,
  type Profile,
  type ProfileSummary,
} from './queries';
export { updateProfileSchema, type UpdateProfileInput } from './schema';
