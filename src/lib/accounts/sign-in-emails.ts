type Identity = { provider: string; identity_data?: Record<string, unknown> };
type Account = { email?: string; email_confirmed_at?: string; identities?: Identity[] };

// Private account settings only. Never infer one provider's email from another.
export function signInEmails(user: Account, emailPasswordEnabled: boolean) {
  const result: Record<"google" | "discord" | "email", string | null> = { google: null, discord: null, email: null };
  for (const provider of ["google", "discord"] as const) {
    const email = user.identities?.find(identity => identity.provider === provider)?.identity_data?.email;
    if (typeof email === "string" && email.trim()) result[provider] = email.trim();
  }
  if (emailPasswordEnabled && user.email_confirmed_at && user.email) result.email = user.email;
  return result;
}
