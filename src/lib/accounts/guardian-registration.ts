import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";
import { studioOriginAllowed } from "@/lib/esports/studio-origin";

export const guardianCookie = "infirals_guardian_signup";
export const adultRegistrationCookie = "infirals_adult_signup";
export const oauthSignupCookie = "infirals_oauth_signup";
export const guardianMaxAge = 4 * 24 * 60 * 60;
export type RegistrationKind = "guardian" | "adult";
type RegistrationStatus = { status: "pending" | "review" | "approved" | "used" | "closed"; reference: string | null };

export function guardianRegistrationConfigured() {
  return process.env.INFIRALS_GUARDIAN_REGISTRATION === "true";
}

export function teenSignupConfigured() {
  return guardianRegistrationConfigured() && process.env.INFIRALS_TEEN_SIGNUP === "true";
}

export function guardianAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret) throw new Error("Registration service is unavailable");
  return createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function oauthGuardReady() {
  if (!guardianRegistrationConfigured()) return false;
  try {
    const { data, error } = await guardianAdmin().rpc("account_oauth_guard_ready").abortSignal(AbortSignal.timeout(2500));
    return !error && data === true;
  } catch {
    return false;
  }
}

export function registrationOriginAllowed(request: NextRequest) {
  return studioOriginAllowed(request, process.env.MEMBER_PROFILE_ORIGIN ??
    (process.env.NODE_ENV === "development" ? request.nextUrl.origin : "https://infirals.in"), process.env.NODE_ENV === "development");
}

export function usesLocalSignupFixture(request: NextRequest) {
  return process.env.NODE_ENV === "development"
    && process.env.MEMBER_PROFILE_ISOLATED_TEST === "yes"
    && /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(request.headers.get("host") ?? "")
    && /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?\/?$/.test(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
}

export function newGuardianSecret() {
  return randomBytes(32).toString("hex");
}

export function guardianHash(value: unknown) {
  if (typeof value !== "string" || !/^[a-f0-9]{64}$/.test(value)) return null;
  return signupHash(value);
}

export function signupHash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export async function validRegistrationCaptcha(token: unknown, secret = process.env.TURNSTILE_SECRET_KEY) {
  if (!secret || typeof token !== "string" || !token || token.length > 2048) return false;
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST", body: new URLSearchParams({ secret, response: token }), cache: "no-store", signal: AbortSignal.timeout(5000),
  });
  return response.ok && (await response.json()).success === true;
}

export async function guardianStatus(admin: SupabaseClient, secret: string | undefined, kind: RegistrationKind, legacyUser: string | null = null) {
  const teen = guardianHash(secret);
  if (!teen) return null;
  const { data, error } = await admin.rpc("guardian_status", { teen, case_kind: kind, legacy_user: legacyUser });
  if (error) throw new Error("Registration service is unavailable");
  return data as RegistrationStatus | null;
}

export async function guardianAccountState(client: SupabaseClient) {
  if (!guardianRegistrationConfigured()) return "ordinary";
  const { data, error } = await client.rpc("guardian_account_state");
  if (error || !["ordinary", "private", "held", "closed", "age_missing", "age_review"].includes(data)) throw new Error("Account availability could not be verified");
  return data as "ordinary" | "private" | "held" | "closed" | "age_missing" | "age_review";
}

export async function guardianIdentityActive(client: SupabaseClient) {
  if (!guardianRegistrationConfigured()) return true;
  const { data, error } = await client.rpc("guardian_identity_active");
  return !error && data === true;
}
