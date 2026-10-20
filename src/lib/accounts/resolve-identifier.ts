import "server-only";
import { createClient } from "@supabase/supabase-js";
import { normalizeUsername, validUsername } from "./profile";

export async function resolveIdentifier(identifier: string): Promise<{ email: string | null; unavailable?: boolean }> {
  const value = identifier.trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254) return { email: value };
  const username = normalizeUsername(value);
  if (!validUsername(username)) return { email: null };
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) return { email: null, unavailable: true };
  // Elevated lookup is confined to this server module. Never return a resolved email.
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.from("account_profiles").select("user_id").eq("username", username).maybeSingle();
  if (error) return { email: null, unavailable: true };
  if (!data) return { email: null };
  const { data: member, error: memberError } = await admin.auth.admin.getUserById(data.user_id);
  if (memberError) return { email: null, unavailable: true };
  return { email: member.user?.email ?? null };
}
