import { NextResponse, type NextRequest } from "next/server";
import { guardianAdmin, guardianHash, registrationOriginAllowed, signupHash } from "@/lib/accounts/guardian-registration";
import { guardianCaseKey, kaiGuardianConfig, signupEmail } from "@/lib/accounts/kai-guardian";
import { readRequestText } from "@/lib/security/request-body.mjs";

function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } });
}

export async function POST(request: NextRequest) {
  const settings = kaiGuardianConfig(request.headers.get("host"));
  if (!settings) return reply({ error: "Signup email confirmation is unavailable." }, 404);
  if (!registrationOriginAllowed(request)) return reply({ error: "Open the confirmation on INFIRALS." }, 403);
  let input;
  try { input = JSON.parse(await readRequestText(request, 4096)); }
  catch { return reply({ error: "Check the request and try again." }, 400); }
  if (typeof input?.key !== "string") return reply({ error: "Open the link INFIRALS sent to your inbox." }, 400);
  const invite = guardianHash(input.key);
  if (!invite) return reply({ error: "Open the link INFIRALS sent to your inbox." }, 400);
  try {
    const admin = guardianAdmin();
    if (input.action === "status") {
      const { data, error } = await admin.rpc("guardian_kai_confirmation_status", { invite });
      if (error) throw new Error();
      return data ? reply({ status: data }) : reply({ error: "This link has expired or closed." }, 404);
    }
    const email = signupEmail(input.childEmail);
    if (input.action !== "confirm" || input.accepted !== true || !email) {
      return reply({ error: "Enter the teen’s signup email and confirm your permission." }, 400);
    }
    const withdrawal = guardianCaseKey(settings.secret, "withdraw", input.key);
    const { data, error } = await admin.rpc("guardian_confirm_kai_email", {
      invite, parent: signupHash(withdrawal), child_email: signupHash(email),
    });
    if (error) throw new Error();
    if (!data) return reply({ error: "Use the teen’s own email. If you already approved a different email, this link can’t change it." }, 409);
    return reply({ status: "approved", withdrawal });
  } catch {
    return reply({ error: "We couldn’t confirm this signup. Try again." }, 503);
  }
}
