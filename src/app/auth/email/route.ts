import {readRequestText,RequestBodyError} from "@/lib/security/request-body.mjs";
import { NextResponse, type NextRequest } from "next/server";
import { accountsEnabled } from "@/lib/accounts";
import { resolveIdentifier } from "@/lib/accounts/resolve-identifier";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const reply = (body: object, status: number) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
  if (!accountsEnabled()) return reply({ error: "Accounts are unavailable." }, 404);
  // Next's local runtime URL may use localhost while the browser uses 127.0.0.1.
  // Compare the exact browser origin to the incoming Host, without trusting forwarded hosts.
  const origin = `${request.nextUrl.protocol}//${request.headers.get("host")}`;
  if (request.headers.get("origin") !== origin) return reply({ error: "Request origin is invalid." }, 403);
  if (Number(request.headers.get("content-length")) > 4096) return reply({ error: "Request is too large." }, 413);
  let body;
  try {
    const raw = await readRequestText(request,4096);
    if (raw.length > 4096) return reply({ error: "Request is too large." }, 413);
    body = JSON.parse(raw);
  } catch (error) { return reply({ error: "Invalid request." }, error instanceof RequestBodyError ? error.status : 400); }
  if (typeof body?.identifier !== "string" || body.identifier.length > 254 || !["password", "send", "verify", "recovery"].includes(body?.action)) return reply({ error: "Check your sign-in details." }, 400);
  if (body.action !== "verify" && (typeof body.captchaToken !== "string" || !body.captchaToken || body.captchaToken.length > 4096)) return reply({ error: "Complete the security check first." }, 400);
  if (body.action === "password" && (typeof body.password !== "string" || !body.password || body.password.length > 128)) return reply({ error: "Check your sign-in details." }, 400);
  if (body.action === "verify" && (typeof body.code !== "string" || !/^[0-9]{6,10}$/.test(body.code))) return reply({ error: "Check your verification code." }, 400);
  try {
    const resolved = await resolveIdentifier(body.identifier);
    if (resolved.unavailable) return reply({ error: "Username sign-in is unavailable right now. Please use your email address." }, 503);
    const supabase = await createClient();
    // Unknown usernames use the same generic result, without returning account information.
    if (!resolved.email) return body.action === "send" || body.action === "recovery" ? reply({ ok: true }, 200) : reply({ error: body.action === "verify" ? "That code is invalid or expired. Please try again." : "Couldn’t complete sign-in. Check your details or try again later." }, 400);
    let result;
    if (body.action === "password") result = await supabase.auth.signInWithPassword({ email: resolved.email, password: body.password, options: { captchaToken: body.captchaToken } });
    else if (body.action === "send") result = await supabase.auth.signInWithOtp({ email: resolved.email, options: { captchaToken: body.captchaToken, shouldCreateUser: false } });
    else if (body.action === "recovery") result = await supabase.auth.resetPasswordForEmail(resolved.email, { captchaToken: body.captchaToken });
    else result = await supabase.auth.verifyOtp({ email: resolved.email, token: body.code, type: body.recovery === true ? "recovery" : "email" });
    if (result.error) return reply({ error: body.action === "verify" ? "That code is invalid or expired. Please try again." : "Couldn’t complete sign-in. Check your details or try again later." }, 400);
    return reply({ ok: true }, 200);
  } catch { return reply({ error: "Connection interrupted. Please try again." }, 503); }
}
