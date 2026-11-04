import {readRequestText,RequestBodyError} from "@/lib/security/request-body.mjs";
import { createClient as createAuthClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { profileRequest } from "@/lib/member-profile/server";
import { passwordEmailRedirect } from "@/lib/accounts/password-email.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });

export async function POST(request: Request) {
  try {
    const origin = process.env.MEMBER_PROFILE_ORIGIN;
    if (!origin || process.env.MEMBER_PROFILE_AUTH_URL !== process.env.NEXT_PUBLIC_SUPABASE_URL) return reply({ error: "Password settings are unavailable." }, 503);
    if (request.headers.get("origin") !== origin || ["cross-site", "same-site"].includes(request.headers.get("sec-fetch-site") ?? "")) return reply({ error: "This request is not allowed." }, 403);
    if (Number(request.headers.get("content-length") ?? 0) > 8192) return reply({ error: "Invalid request." }, 400);
    const raw = await readRequestText(request,8192);
    if (raw.length > 8192) return reply({ error: "Invalid request." }, 400);
    let body;
    try { body = JSON.parse(raw); } catch { return reply({ error: "Invalid request." }, 400); }
    const fields: Record<string, string[]> = { status: ["action"], send: ["action", "captchaToken", "mode"], save: ["action", "code", "password", "mode"] };
    if (!body || !fields[body.action] || Object.keys(body).length !== fields[body.action].length || Object.keys(body).some(key => !fields[body.action].includes(key))) return reply({ error: "Invalid request." }, 400);
    if (body.action !== "status" && !["add", "change"].includes(body.mode)) return reply({ error: "Choose add or change password." }, 400);
    if (body.action === "send" && (typeof body.captchaToken !== "string" || !body.captchaToken || body.captchaToken.length > 4096)) return reply({ error: "Complete the security check first." }, 400);
    if (body.action === "save" && (typeof body.code !== "string" || !/^\d{6,10}$/.test(body.code) || typeof body.password !== "string" || body.password.length < 12 || body.password.length > 128)) return reply({ error: "Enter your email code and a password between 12 and 128 characters." }, 400);
    const gate = await profileRequest(new Request(request.url, { headers: request.headers }), "");
    if (!gate.ok) return gate;
    const owner = await gate.json();
    const current = await (await createClient()).auth.getUser();
    const user = current.data.user;
    if (current.error || !user) return reply({ error: "Sign in again before changing your password." }, 401);
    if (!user.email || !user.email_confirmed_at) return reply({ error: "A verified account email is required." }, 409);
    // The database checks the Auth password hash, rather than guessing from an email identity.
    if (typeof owner.emailPasswordEnabled !== "boolean") return reply({ error: "Password status is unavailable. Please try again." }, 503);
    const hasPassword = owner.emailPasswordEnabled === true;
    if (body.action === "status") return reply({ hasPassword });
    if ((body.mode === "change") !== hasPassword) return reply({ error: hasPassword ? "A password already exists. Reopen Manage password to change it." : "Add a password with email OTP before changing it." }, 409);
    // Never accept a destination email or account ID from the caller.
    const verifier = createAuthClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(15000) }) } });
    if (body.action === "send") {
      const sent = await verifier.auth.resetPasswordForEmail(user.email, { captchaToken: body.captchaToken, redirectTo: passwordEmailRedirect(origin, body.mode) });
      return sent.error ? reply({ error: "The code could not be sent. Wait a minute and try again." }, 429) : reply({ sent: true });
    }
    // Consume a recovery OTP for this exact owner before attempting any update.
    const verified = await verifier.auth.verifyOtp({ email: user.email, token: body.code, type: "recovery" });
    try {
      if (verified.error || !verified.data.session || verified.data.user?.id !== user.id) return reply({ error: "That code is invalid or expired. Request a new code." }, 400);
      const updated = await verifier.auth.updateUser({ password: body.password });
      if (updated.error) return reply({ error: updated.error.code === "weak_password" ? "Choose a stronger password and request a new code." : updated.error.code === "same_password" ? "Choose a different password and request a new code." : "Password could not be changed. Request a new code and try again." }, 409);
      return updated.data.user?.id === user.id ? reply({ updated: true }) : reply({ error: "Password update could not be confirmed." }, 409);
    } finally {
      if (verified.data.session) await verifier.auth.signOut({ scope: "local" }).catch(() => {});
    }
  } catch (error) { if(error instanceof RequestBodyError)return reply({error:"Invalid request."},error.status); return reply({ error: "Password settings are temporarily unavailable. Request a new code and try again." }, 503); }
}
