import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { accountsEnabled } from "@/lib/accounts";
import { accountCompletionPath, profileReturnPath } from "@/lib/accounts/return-path";
import { guardianRegistrationConfigured, oauthSignupCookie } from "@/lib/accounts/guardian-registration";

function finish(response: NextResponse) {
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.cookies.set(oauthSignupCookie, "", { path: "/auth/callback", maxAge: 0 });
  return response;
}

export async function GET(request: NextRequest) {
  // Preserve the browser origin when Next's internal runtime URL uses localhost.
  // Ignore forwarded-host overrides, as in the account/sign-in handlers.
  const origin = `${request.nextUrl.protocol}//${request.headers.get("host")}`;
  const code = request.nextUrl.searchParams.get("code");
  if (accountsEnabled() && code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return finish(NextResponse.redirect(new URL(accountCompletionPath(request.nextUrl.searchParams.get("returnTo"), guardianRegistrationConfigured()), origin)));
    }
  }
  const signup = request.cookies.get(oauthSignupCookie)?.value;
  const params = request.nextUrl.searchParams;
  const explicitLogin = params.get("intent") === "login";
  // GoTrue may return the database message inside its PostgreSQL error string.
  const requiresSignup = (explicitLogin || !signup) && !code
    && /\bINFIRALS_OAUTH_SIGNUP_REQUIRED\b/.test(params.get("error_description") ?? "");
  const failed = new URL("/auth", origin);
  if (requiresSignup) failed.searchParams.set("error", "account-required");
  else if (!explicitLogin && (signup === "direct" || signup === "1")) {
    failed.searchParams.set("view", "signup");
    failed.searchParams.set("error", signup === "direct" ? "signup-provider" : "signup-oauth");
  } else failed.searchParams.set("error", "callback");
  const returnTo = profileReturnPath(params.get("returnTo"));
  if (returnTo !== "/account") failed.searchParams.set("returnTo", returnTo);
  return finish(NextResponse.redirect(failed));
}
