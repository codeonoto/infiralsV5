import { NextResponse, type NextRequest } from "next/server";
import { accountsEnabled } from "@/lib/accounts";
import {
  adultRegistrationCookie, guardianAdmin, guardianCookie, guardianHash, guardianRegistrationConfigured,
  guardianStatus, oauthSignupCookie, registrationOriginAllowed, usesLocalSignupFixture, validRegistrationCaptcha,
} from "@/lib/accounts/guardian-registration";
import { registrationDate, under18AtRegistration, validBirthdate } from "@/lib/accounts/profile";
import { profileReturnPath } from "@/lib/accounts/return-path";
import { readRequestText } from "@/lib/security/request-body.mjs";
import { createClient } from "@/lib/supabase/server";
import { adultSignupEvidence, kaiAdultCookie, kaiAdultRequired } from "@/lib/accounts/kai-adult";
import { kaiLocalReview } from "@/lib/accounts/kai-preview";

const providerOrigins = { google: "https://accounts.google.com", discord: "https://discord.com" };
const flowIdPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } });
}

export async function POST(request: NextRequest) {
  const host = request.headers.get("host");
  if (kaiLocalReview(host)) return reply({ error: "Account creation is paused for local review." }, 403);
  if (!accountsEnabled() || !guardianRegistrationConfigured()) return reply({ error: "Signup is unavailable." }, 404);
  if (!registrationOriginAllowed(request)) return reply({ error: "Open signup on INFIRALS." }, 403);
  let input;
  try { input = JSON.parse(await readRequestText(request, 4096)); }
  catch { return reply({ error: "Check the form and try again." }, 400); }
  const { age, dob, captchaToken } = input ?? {};
  const provider: unknown = input?.provider;
  if (provider !== "google" && provider !== "discord") return reply({ error: "Choose Google or Discord." }, 400);
  if (age !== "adult" && age !== "teen") return reply({ error: "Enter your date of birth to continue." }, 400);
  const evidence = age === "adult" && kaiAdultRequired()
    ? adultSignupEvidence(request.cookies.get(kaiAdultCookie)?.value, dob, host) : null;
  if (age === "adult" && kaiAdultRequired() && !evidence) {
    return reply({ code: "adult_verification_required", error: "Verify your age with Kai to continue." }, 403);
  }
  try {
    if (!await validRegistrationCaptcha(captchaToken)) return reply({ error: "Complete the security check and try again." }, 403);
    const admin = guardianAdmin();
    const adultCookie = request.cookies.get(adultRegistrationCookie)?.value;
    const review = age === "adult" ? await guardianStatus(admin, adultCookie, "adult") : null;
    if (review?.status === "review") {
      return reply({ code: "age_review_required", error: "Use the email confirmed during your age review." }, 403);
    }
    const signupKind = age === "teen" ? "guardian" : review?.status === "approved" ? "reviewed_adult" : "adult";
    if (signupKind === "adult") {
      const today = registrationDate();
      if (typeof dob !== "string" || !validBirthdate(dob, today)) return reply({ error: "Enter a valid date of birth." }, 400);
      if (under18AtRegistration(dob, today)) return reply({ code: "guardian_required", error: "Parent or guardian approval is required." }, 403);
    }

    const callback = new URL("/auth/callback", request.headers.get("origin")!);
    const returnTo = profileReturnPath(typeof input.returnTo === "string" ? input.returnTo : null);
    if (returnTo !== "/account") callback.searchParams.set("returnTo", returnTo);
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider, options: { redirectTo: callback.href, skipBrowserRedirect: true },
    });
    if (error || !data.url) throw error ?? new Error();
    const upstream = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!);
    const authorize = new URL(data.url);
    if (authorize.origin !== upstream.origin || authorize.pathname !== "/auth/v1/authorize") throw new Error();
    const started = await fetch(authorize, { redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(8000) });
    const location = started.headers.get("location");
    if (!location || ![302, 303].includes(started.status)) throw new Error();
    const providerUrl = new URL(location, authorize);
    const fixtureFlow = usesLocalSignupFixture(request) && providerUrl.origin === upstream.origin
      ? /^\/review\/oauth\/([0-9a-f-]+)$/.exec(providerUrl.pathname)?.[1] : undefined;
    if (!fixtureFlow && providerUrl.origin !== providerOrigins[provider]) throw new Error();
    const flow = fixtureFlow ?? providerUrl.searchParams.get("state");
    if (!flow || !flowIdPattern.test(flow)) throw new Error();

    const { data: status, error: intentError } = await admin.rpc("register_signup_oauth_intent", {
      flow, oauth_provider: provider, dob: signupKind === "adult" ? dob : null, callback: callback.href, signup_kind: signupKind,
      guardian_path: guardianHash(signupKind === "reviewed_adult" ? adultCookie : request.cookies.get(guardianCookie)?.value),
      ...(evidence && { evidence }),
    });
    if (intentError) throw intentError;
    if (status === "guardian_request_pending") return reply({ code: status, error: "Cancel the open parent request to continue with 18+ signup." }, 409);
    if (status === "review_required") return reply({ code: "age_review_required", error: "An age check is needed before you can continue on this browser." }, 403);
    if (status === "verification_required") return reply({ code: "adult_verification_required", error: "Start a new age check to continue." }, 403);
    if (status === "approval_required") return reply({
      code: signupKind === "guardian" ? "guardian_required" : "age_review_required", error: "Complete approval to continue signup.",
    }, 403);
    if (status !== "issued") throw new Error();

    const response = reply({ url: fixtureFlow ? providerUrl.pathname : providerUrl.href });
    response.cookies.set(oauthSignupCookie, "direct", { path: "/auth/callback", httpOnly: true, sameSite: "lax",
      secure: process.env.NODE_ENV === "production", maxAge: 600 });
    return response;
  } catch {
    return reply({ error: "Couldn’t open signup with this provider. Try again." }, 503);
  }
}
