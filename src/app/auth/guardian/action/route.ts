import { NextResponse, type NextRequest } from "next/server";
import { readRequestText } from "@/lib/security/request-body.mjs";
import { createClient } from "@/lib/supabase/server";
import { adultRegistrationCookie, guardianAccountState, guardianAdmin, guardianCookie, guardianHash, guardianMaxAge, guardianRegistrationConfigured, guardianStatus, newGuardianSecret, registrationOriginAllowed, teenSignupConfigured, validRegistrationCaptcha } from "@/lib/accounts/guardian-registration";
import { guardianVerification, guardianVerifierConfigured } from "@/lib/accounts/guardian-verifier";

const referencePattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const parentCookie = (reference: string) => `infirals_guardian_parent_${reference}`;

function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } });
}

export async function POST(request: NextRequest) {
  if (!guardianRegistrationConfigured()) return reply({ error: "Guardian signup is unavailable." }, 404);
  if (!registrationOriginAllowed(request)) return reply({ error: "Open this form on INFIRALS." }, 403);
  let input;
  try { input = JSON.parse(await readRequestText(request, 3072)); }
  catch { return reply({ error: "Check the form and try again." }, 400); }

  try {
    const kind = input?.kind === "adult" ? "adult" : "guardian";
    if (!teenSignupConfigured() && (["consent", "parent_verify", "parent_finish"].includes(input?.action)
      || (kind === "guardian" && input?.action === "start"))) return reply({ error: "Under-18 signup is paused." }, 403);
    const admin = guardianAdmin();
    const legacy = input?.legacy === true && kind === "guardian";
    const cookieName = kind === "adult" ? adultRegistrationCookie : legacy ? `${guardianCookie}_existing` : guardianCookie;
    const existing = request.cookies.get(cookieName)?.value;
    let legacyUser: string | null = null;
    if (legacy && ["start", "status", "cancel"].includes(input?.action)) {
      const client = await createClient();
      const { data: { user }, error } = await client.auth.getUser();
      if (error || !user) return reply({ error: "Sign in to the account that needs guardian approval." }, 401);
      if (input.action === "start") {
        const state = await guardianAccountState(client);
        if (state === "private" || state === "closed") return reply({ error: "This account does not need a new guardian approval." }, 403);
      }
      legacyUser = user.id;
    }
    if (input?.action === "status") return reply(await guardianStatus(admin, existing, kind, legacyUser) ?? { status: null, reference: null });
    if (input?.action === "cancel" || input?.action === "cancel_unsubmitted") {
      const unsubmitted = input.action === "cancel_unsubmitted";
      if (unsubmitted && (kind !== "guardian" || legacy)) return reply({ error: "This request can’t be cancelled here." }, 400);
      const teen = guardianHash(existing);
      if (!teen || (legacy && !await guardianStatus(admin, existing, kind, legacyUser))) return reply({ error: "No active request was found on this browser." }, 404);
      const { data, error } = await admin.rpc("guardian_cancel", { teen, case_kind: unsubmitted ? "unsubmitted_guardian" : kind });
      if (error) throw new Error();
      return data ? reply({ status: "closed" }) : reply({ error: "This request can no longer be cancelled here. Contact support for help." }, 409);
    }
    if (input?.action === "start") {
      if (!await validRegistrationCaptcha(input.captchaToken)) return reply({ error: "Complete the security check and try again." }, 403);
      if (kind === "adult" && input.accepted !== true) return reply({ error: "Agree to the age verification notice to continue." }, 400);
      const current = await guardianStatus(admin, existing, kind, legacyUser);
      const status = current?.status;
      if (status && status !== "closed" && status !== "used" && status !== "pending") return reply({ error: "You already have a request. Check its status on this browser." }, 409);
      const teen = status === "pending" && existing ? existing : newGuardianSecret();
      const invite = newGuardianSecret();
      const args = { teen: guardianHash(teen), invite: guardianHash(invite) };
      const { data, error } = status === "pending" ? await admin.rpc("guardian_rotate_invite", args)
        : await admin.rpc("guardian_start", { ...args, legacy_user: legacyUser, case_kind: kind });
      if (error) return reply({ error: "Guardian requests are temporarily unavailable." }, 503);
      if (!data) return reply({ error: "Check the original browser for an existing request, or contact support." }, 409);
      const response = reply(kind === "adult" ? { status: "review", reference: data } : { status: "pending", invite });
      response.cookies.set(cookieName, teen, { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/auth", maxAge: guardianMaxAge });
      return response;
    }
    if (["parent_status", "parent_verify", "parent_finish"].includes(input?.action)) {
      const reference = input.reference;
      if (typeof reference !== "string" || !referencePattern.test(reference)) return reply({ error: "This verification link is invalid." }, 400);
      const key = request.cookies.get(parentCookie(reference))?.value;
      const parent = guardianHash(key);
      if (!parent) return reply({ error: "Continue in the browser where you opened the parent link." }, 403);
      const { data: current, error: statusError } = await admin.rpc("guardian_parent_case", { review_id: reference, parent });
      if (statusError) throw new Error();
      if (!current) return reply({ error: "This approval request has expired or closed." }, 404);
      if (current.status === "approved") return reply({ status: "approved", reference, withdrawal: key });
      let check;
      try { check = await guardianVerification(reference, input.action === "parent_verify", request.headers.get("origin")); }
      catch { return reply({ status: "review", stage: "manual", reference, withdrawal: key }); }
      if (input.action !== "parent_finish") {
        return reply({ status: "review", stage: check.stage, redirect: check.stage === "pending" ? check.url : undefined, reference, withdrawal: key });
      }
      if (check.stage !== "verified") return reply({ error: "Complete verification before approving signup." }, 403);
      const { data, error } = await admin.rpc("guardian_verify_parent", {
        review_id: reference, parent, evidence: check.evidence, email_digest: check.emailDigest,
      });
      if (error?.code === "23505") return reply({ error: "This proof has already been used. Contact support for help with this request." }, 409);
      if (error) throw new Error();
      return data ? reply({ status: "approved", reference, withdrawal: key })
        : reply({ error: "We couldn’t approve this request. Contact support for help." }, 409);
    }
    const token = guardianHash(input?.token);
    if (!token) return reply({ error: "This link is invalid." }, 400);
    if (input.action === "consent" && input.accepted === true) {
      const key = newGuardianSecret();
      const { data, error } = await admin.rpc("guardian_consent", { invite: token, parent: guardianHash(key) });
      if (error) throw new Error();
      if (!data) return reply({ error: "This approval link has expired or was already used." }, 409);
      const response = reply({ status: "review", stage: guardianVerifierConfigured() ? "pending" : "manual", reference: data, withdrawal: key });
      response.cookies.set(parentCookie(data), key, { httpOnly: true, sameSite: "lax",
        secure: process.env.NODE_ENV === "production", path: "/auth/guardian", maxAge: guardianMaxAge });
      return response;
    }
    if (input.action === "withdraw" && input.confirmed === true) {
      const { data, error } = await admin.rpc("guardian_withdraw", { parent: token });
      if (error) throw new Error();
      return data ? reply({ status: "closed" }) : reply({ error: "This link is invalid or expired." }, 404);
    }
    return reply({ error: "Check the form and try again." }, 400);
  } catch {
    return reply({ error: "Guardian requests are temporarily unavailable." }, 503);
  }
}
