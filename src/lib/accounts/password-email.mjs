// This marker chooses email copy only. OTP verification and saved password
// capability remain the authority for permitting a password update.
export const passwordEmailOrigins = ['http://localhost:3001', 'http://127.0.0.1:3001', 'https://infirals.in', 'https://www.infirals.in'];

export function passwordEmailRedirect(origin, mode) {
  const url = new URL('/auth', origin);
  url.searchParams.set('password_action', mode === 'add' ? 'first' : 'change');
  return url.href;
}

export function passwordEmailCondition(mode) {
  return `or ${passwordEmailOrigins.map(origin => `(eq .RedirectTo "${passwordEmailRedirect(origin, mode)}")`).join(' ')}`;
}

export const passwordEmailSubject = 'Your INFIRALS password verification code';
