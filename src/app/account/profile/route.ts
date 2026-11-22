import {readRequestText,RequestBodyError} from "@/lib/security/request-body.mjs";
import { NextResponse, type NextRequest } from "next/server";
import { accountsEnabled } from "@/lib/accounts";
import { createClient } from "@/lib/supabase/server";
import { normalizeUsername, registrationDate, under18AtRegistration, validUsername, validBirthdate } from "@/lib/accounts/profile";
import { guardianRegistrationConfigured } from "@/lib/accounts/guardian-registration";

export async function POST(request: NextRequest) {
  const reply = (body: object, status: number) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
  if (!accountsEnabled()) return reply({ error: "Accounts are unavailable." }, 404);
  // Match the browser's incoming Host, as in /auth/email. Next's internal
  // runtime URL may use localhost for a request made through 127.0.0.1.
  const origin = `${request.nextUrl.protocol}//${request.headers.get("host")}`;
  if (request.headers.get("origin") !== origin) return reply({ error: "Request origin is invalid." }, 403);
  if (Number(request.headers.get("content-length")) > 4096) return reply({ error: "Request is too large." }, 413);
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return reply({ error: "Sign in to finish your account." }, 401);
  let body;
  try {
    const raw = await readRequestText(request,4096);
    if (raw.length > 4096) return reply({ error: "Request is too large." }, 413);
    body = JSON.parse(raw);
  } catch (error) { return reply({ error: "Invalid request." }, error instanceof RequestBodyError ? error.status : 400); }
  const username = typeof body?.username === "string" ? normalizeUsername(body.username) : "";
  if (!validUsername(username) || body?.termsAccepted !== true || typeof body?.marketingOptIn !== "boolean") return reply({ error: "Choose a valid username and accept the Terms of Service." }, 400);
  const today = registrationDate();
  if (typeof body?.dob !== "string" || !validBirthdate(body.dob, today)) return reply({ error: "Enter a valid date of birth that is not in the future." }, 400);
  const guardianSignup = guardianRegistrationConfigured();
  if (guardianSignup) {
    const { data: signupDob, error: birthdateError } = await supabase.rpc("account_signup_birthdate");
    if (birthdateError) return reply({ error: "Couldn’t check your signup details. Try again." }, 503);
    if (signupDob && signupDob !== body.dob) return reply({ error: "Use the date of birth from signup." }, 409);
  }
  const needsAgeCheck = guardianSignup && under18AtRegistration(body.dob, today);
  if (needsAgeCheck) {
    const { data, error } = await supabase.rpc("guardian_note_onboarding_age", { dob: body.dob });
    if (error) return reply({ error: "Couldn’t check your account eligibility. Please try again." }, 503);
    if (data === true) return reply({ code: "guardian_required", error: "Verified guardian approval is needed to finish setup." }, 403);
  }
  const { error: profileError } = await supabase.rpc("complete_account_profile", { p_username: username, p_marketing_opt_in: body.marketingOptIn, p_terms_accepted: true, p_date_of_birth: body.dob });
  if (profileError?.code === "42501" && needsAgeCheck) {
    return reply({ code: "guardian_required", error: "Verified guardian approval is needed to finish setup." }, 403);
  }
  if (profileError) return reply({ error: profileError.code === "23505" ? "That username is taken. Please choose another." : "Couldn’t save your profile. Please try again." }, profileError.code === "23505" ? 409 : 503);
  return reply({ ok: true }, 200);
}
