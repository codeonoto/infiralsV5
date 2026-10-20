// Copy selection only. A marker never authorizes an account action.
export const deletionEmailOrigins = ['http://localhost:3001', 'http://127.0.0.1:3001', 'https://infirals.in', 'https://www.infirals.in'];
export function deletionEmailRedirect(origin, intent) {
  if (!['schedule', 'delete_now'].includes(intent)) throw new Error('INVALID_INTENT');
  const url = new URL('/account/deletion', origin);
  url.searchParams.set('email_action', intent);
  return url.href;
}
export function deletionEmailCondition(intent) {
  return `or ${deletionEmailOrigins.map(origin => `(eq .RedirectTo "${deletionEmailRedirect(origin, intent)}")`).join(' ')}`;
}
export const deletionEmailCopy = {
  schedule: {subject:'Verify your INFIRALS account deletion request', title:'Confirm account deactivation.', description:'Enter this code in the INFIRALS Delete account window to verify your deletion request. Your account will be deactivated only after you confirm. You will then have 24 hours to cancel before permanent deletion.'},
  delete_now: {subject:'Verify permanent deletion of your INFIRALS account', title:'Confirm permanent deletion.', description:'Enter this code in the INFIRALS Delete permanently now window. After verification, type DELETE and confirm to permanently delete your account, profile and uploaded profile media. This cannot be undone. Your Google, Discord and other connected provider accounts will not be deleted.'},
};
