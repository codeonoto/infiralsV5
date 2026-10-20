export function accountsEnabled() {
  return process.env.NEXT_PUBLIC_ACCOUNTS_ENABLED === "true"
    && Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL)
    && Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
    && Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
}
