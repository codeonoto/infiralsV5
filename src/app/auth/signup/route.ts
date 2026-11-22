import { NextResponse, type NextRequest } from "next/server";
import { accountsEnabled } from "@/lib/accounts";
import { ACCOUNT_TERMS_VERSION, normalizeUsername, registrationDate, validBirthdate, validUsername } from "@/lib/accounts/profile";
import { readRequestText } from "@/lib/security/request-body.mjs";
import { createClient } from "@/lib/supabase/server";
import { adultRegistrationCookie, guardianAdmin, guardianCookie, guardianHash, guardianRegistrationConfigured, guardianStatus, newGuardianSecret, oauthSignupCookie, registrationOriginAllowed, signupHash, teenSignupConfigured, usesLocalSignupFixture, validRegistrationCaptcha } from "@/lib/accounts/guardian-registration";
import { adultSignupEvidence, kaiAdultCookie, kaiAdultRequired } from "@/lib/accounts/kai-adult";
import { kaiLocalReview } from "@/lib/accounts/kai-preview";

function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const host = request.headers.get("host");
  if (kaiLocalReview(host)) return reply({ error: "Account creation is paused for local review." }, 403);
  if (!accountsEnabled() || !guardianRegistrationConfigured()) return reply({ error: "Signup is unavailable." }, 404);
  if (!registrationOriginAllowed(request)) return reply({ error: "Open signup on INFIRALS." }, 403);
  let input;
  try { input = JSON.parse(await readRequestText(request, 8192)); }
  catch { return reply({ error: "Check the form and try again." }, 400); }
  const email = typeof input?.email === "string" ? input.email.trim().toLowerCase() : "";
  const username = typeof input?.username === "string" ? normalizeUsername(input.username) : undefined;
  const provider = input?.provider ?? null;
  if (provider !== null && provider !== "google" && provider !== "discord") return reply({ error: "Choose Google, Discord or email." }, 400);
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) || email.length > 254
      || (!provider && (typeof input.password !== "string" || input.password.length < 8 || input.password.length > 128
        || (input.username !== undefined && (!username || !validUsername(username)))))
      || typeof input.captchaToken !== "string" || !input.captchaToken || input.captchaToken.length > 4096
      || input.termsAccepted !== true || !["adult", "teen"].includes(input.age)) {
    return reply({ error: "Check your signup details and complete the security check." }, 400);
  }
  if (usesLocalSignupFixture(request) && !email.endsWith("@example.test")) {
    return reply({
      code: "local_signup_email_required",
      error: "Use an @example.test address for local signup, such as adult@example.test.",
    }, 400);
  }
  const adult = input.age === "adult";
  const evidence = adult && kaiAdultRequired()
    ? adultSignupEvidence(request.cookies.get(kaiAdultCookie)?.value, input.dob, host) : null;
  if (adult && kaiAdultRequired() && !evidence) {
    return reply({ code: "adult_verification_required", error: "Verify your age with Kai to continue." }, 403);
  }
  if (!adult && !teenSignupConfigured()) return reply({ error: "Under-18 signup is paused." }, 403);
  const teenSecret = guardianHash(request.cookies.get(guardianCookie)?.value);
  const adultSecret = request.cookies.get(adultRegistrationCookie)?.value;
  const proof = adult ? guardianHash(adultSecret) : teenSecret;
  if (!adult && !proof) return reply({ error: "Continue in the browser where you started verification." }, 403);

  try {
    if (provider && !await validRegistrationCaptcha(input.captchaToken)) {
      return reply({ error: "Complete the security check and try again." }, 403);
    }
    const admin = guardianAdmin();
    const permit = newGuardianSecret();
    const binding = { token: signupHash(permit), email_digest: signupHash(email), oauth_provider: provider };
    let issued = false;
    if (proof) {
      const { data, error } = await admin.rpc("guardian_issue_permit", {
        ...binding, teen: proof, case_kind: adult ? "adult" : "guardian",
        ...(evidence && { evidence }),
      });
      if (error) throw new Error();
      issued = data === true;
    }
    if (!issued && adult && proof) {
      const current = await guardianStatus(admin, adultSecret, "adult");
      if (current?.status === "review" || current?.status === "approved") {
        return reply({ code: "age_review_required", error: "Finish your age review and use the email confirmed during that review." }, 403);
      }
    }
    if (!issued && adult) {
      const dob = input.dob ?? null;
      if (dob !== null && (typeof dob !== "string" || !validBirthdate(dob, registrationDate()))) {
        return reply({ error: "Enter a valid date of birth." }, 400);
      }
      const { data, error } = await admin.rpc("adult_declare_permit", {
        ...binding, dob, guardian_path: teenSecret, ...(evidence && { evidence }),
      });
      if (error || data === "unavailable") throw new Error();
      if (data === "guardian_request_pending") return reply({ code: "guardian_request_pending", error: "Cancel the open parent request to continue with 18+ signup." }, 409);
      if (data === "review_required") return reply({ code: "age_review_required", error: "An age check is needed before you can continue on this browser." }, 403);
      if (data === "underage") return reply({ code: "guardian_required", error: "Ask a parent or legal guardian to approve signup." }, 403);
      if (data === "verification_required") return reply({ code: "adult_verification_required", error: "Start a new age check to continue." }, 403);
      if (data === "pending") return reply({ error: "A signup attempt for this provider is already open. Wait a few minutes and try again." }, 409);
      if (data !== "issued") return reply({ error: "Enter a valid date of birth." }, 400);
      issued = true;
    }
    if (!issued) return reply({ error: "Verified guardian approval is required. Use the email your parent or guardian confirmed." }, 403);
    if (provider) {
      const response = reply({ prepared: true });
      response.cookies.set(oauthSignupCookie, "1", { path: "/auth/callback", httpOnly: true, sameSite: "lax",
        secure: process.env.NODE_ENV === "production", maxAge: 600 });
      return response;
    }
    const supabase = await createClient();
    const { data, error: authError } = await supabase.auth.signUp({ email, password: input.password, options: {
      captchaToken: input.captchaToken, data: { infirals_signup_permit: permit, infirals_username: username,
        marketing_opt_in: adult && input.marketing === true, terms_accepted: true, terms_version: ACCOUNT_TERMS_VERSION },
    } });
    if (authError) return reply({ error: "Couldn’t create your account. Check your details and try again." }, 400);
    return reply({ signedIn: Boolean(data.session) });
  } catch {
    return reply({ error: "Signup is temporarily unavailable." }, 503);
  }
}
