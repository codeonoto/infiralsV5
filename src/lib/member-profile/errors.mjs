import 'server-only';

const statuses = {INVALID_REQUEST:400, FIELD_INVALID:400, DOB_CHANGE_LIMIT_REACHED:409, DOB_CORRECTIONS_UNAVAILABLE:409, SESSION_EXPIRED:401, FORBIDDEN:403,
  UNAVAILABLE:404, REVISION_CONFLICT:409, USERNAME_TAKEN:409, USERNAME_RESERVED:409,
  CONNECTION_COLLISION:409, REQUEST_KEY_REUSED:409, FILE_TOO_LARGE:413, FILE_UNSUPPORTED:415,
  IMAGE_INVALID:422, MODERATION_REJECTED:422, RATE_LIMITED:429, RENAME_COOLDOWN:429,
  SERVICE_UNAVAILABLE:503, PROVIDER_UNAVAILABLE:503, AUTHORIZATION_EXPIRED:410,
  AUTHORIZATION_CANCELLED:400, PROVIDER_IDENTITY_MISSING:422, PROFILE_REQUIRED:409,
  DISCORD_NOT_LINKED:409, DISCORD_USE_SIGNIN:409, STEAM_NOT_CONNECTED:409,STEAM_NOT_CONFIGURED:503,STEAM_UNAVAILABLE:502,STEAM_LIBRARY_PRIVATE:409,LIBRARY_FULL:409};
export class ProfileError extends Error {
  constructor(code) { super(code); this.code = code; this.status = statuses[code] ?? 503; }
}
export function safeError(error) {
  if (error instanceof ProfileError) return error;
  // Match only the complete known database message. Never expose driver diagnostics.
  if (Object.hasOwn(statuses, error?.message)) return new ProfileError(error.message);
  if (error?.message === 'DOB_IMMUTABLE') return new ProfileError('DOB_CORRECTIONS_UNAVAILABLE');
  if (error?.code === '40001' || error?.code === '40P01') return new ProfileError('REVISION_CONFLICT');
  if (['22P02','22007','22008','22003','23514'].includes(error?.code)) return new ProfileError('FIELD_INVALID');
  return new ProfileError('SERVICE_UNAVAILABLE');
}
export function json(value, status = 200) {
  return Response.json(value, {status, headers:{'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff'}});
}
