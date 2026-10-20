// Preserve the fixture in local production previews without publishing it.
export function profileDesignAvailable(host, environment = process.env) {
  if (environment.NODE_ENV === 'development') return true;
  if (environment.MEMBER_PROFILE_DESIGN_PREVIEW_ENABLED !== 'true' || environment.VERCEL === '1' || environment.CF_PAGES === '1') return false;
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(host || '')) return false;
  try {
    const origin = new URL(environment.MEMBER_PROFILE_ORIGIN);
    return origin.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname);
  } catch { return false; }
}
