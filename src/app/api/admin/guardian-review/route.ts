import { NextResponse, type NextRequest } from "next/server";
import { requireAdminIdentity } from "@/lib/esports/admin-page-access";
import { guardianAdmin, guardianRegistrationConfigured, registrationOriginAllowed, signupHash, teenSignupConfigured } from "@/lib/accounts/guardian-registration";
import { under18AtRegistration, validBirthdate } from "@/lib/accounts/profile";
import { readRequestText } from "@/lib/security/request-body.mjs";

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function reply(body: object, status: number) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  if (!guardianRegistrationConfigured()) return reply({ error: "Guardian review is unavailable." }, 404);
  if (!registrationOriginAllowed(request)) return reply({ error: "Open Guardian review on INFIRALS." }, 403);
  const identity = await requireAdminIdentity();
  if (identity.role !== "owner") return reply({ error: "Only the INFIRALS owner can record a guardian review." }, 403);

  let input;
  try { input = JSON.parse(await readRequestText(request, 2048)); }
  catch { return reply({ error: "Check the form and try again." }, 400); }
  if (input?.action === "hold_account" || input?.action === "restore_adult") {
    const hold = input.action === "hold_account";
    if (typeof input.reference !== "string" || !uuid.test(input.reference)
      || typeof input.evidence !== "string" || !/^AR-[A-Za-z0-9_-]{8,60}$/.test(input.evidence) || input.confirmed !== true) {
      return reply({ error: "Enter the account or review ID and internal reference, then confirm the checks." }, 400);
    }
    if (!hold && (typeof input.dob !== "string" || !validBirthdate(input.dob) || under18AtRegistration(input.dob))) {
      return reply({ error: "Enter the verified date of birth for a member who is 18 or older." }, 400);
    }
    try {
      const admin = guardianAdmin();
      const { data, error } = hold ? await admin.rpc("account_age_review_open", {
        member: input.reference, reviewer: identity.actor, report: input.evidence,
      }) : await admin.rpc("account_age_review_restore", {
        review_id: input.reference, reviewer: identity.actor, evidence: input.evidence, dob: input.dob,
      });
      if (error?.code === "23505") return reply({ error: "This verification reference was already used." }, 409);
      if (error) throw new Error();
      return data ? reply(hold ? { status: "held", reference: data } : { status: "restored" }, 200)
        : reply({ error: "Check the account or review ID. The request may already be closed." }, 409);
    } catch {
      return reply({ error: "The account review could not be saved. Try again." }, 503);
    }
  }
  const kind = input?.kind === "adult" ? "adult" : "guardian";
  if (input?.approve === true && kind === "guardian" && !teenSignupConfigured()) return reply({ error: "Under-18 signup is paused." }, 403);
  const email = typeof input?.verifiedEmail === "string" ? input.verifiedEmail.trim().toLowerCase() : "";
  if (typeof input?.reference !== "string" || !uuid.test(input.reference)
      || typeof input.evidence !== "string" || !/^GV-[A-Za-z0-9_-]{8,60}$/.test(input.evidence)
      || typeof input.approve !== "boolean" || (input.approve && input.verified !== true)) {
    return reply({ error: "Enter the review reference and internal verification record. Confirm the checks to approve." }, 400);
  }
  if (input.approve && (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) || email.length > 254)) {
    return reply({ error: "Enter the account email confirmed during verification." }, 400);
  }
  try {
    const { data, error } = await guardianAdmin().rpc("guardian_review", {
      review_id: input.reference, reviewer: identity.actor, evidence: input.evidence, approve: input.approve,
      case_kind: kind, email_digest: input.approve ? signupHash(email) : null,
    });
    if (error?.code === "23505") return reply({ error: "This verification record was already used for an approval." }, 409);
    if (error) throw new Error();
    return data ? reply({ status: input.approve ? "approved" : "closed" }, 200)
      : reply({ error: "This request is unavailable or was already reviewed." }, 409);
  } catch {
    return reply({ error: "The review could not be saved. Please try again." }, 503);
  }
}
