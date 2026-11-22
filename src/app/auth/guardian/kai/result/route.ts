import { NextResponse, type NextRequest } from "next/server";
import { guardianAdmin, guardianCookie, guardianStatus, registrationOriginAllowed, signupHash } from "@/lib/accounts/guardian-registration";
import { guardianCaseKey, kaiGuardianConfig, kaiGuardianLifetime, kaiGuardianPath, kaiGuardianReceipt, kaiParentResult, sendKaiParentConfirmation } from "@/lib/accounts/kai-guardian";
import { claimKaiResult, readKaiReceipt, sealKaiReceipt } from "@/lib/accounts/kai-preview";
import { readRequestText } from "@/lib/security/request-body.mjs";

const resultPath = `${kaiGuardianPath}/result`;

function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } });
}

export async function POST(request: NextRequest) {
  const settings = kaiGuardianConfig(request.headers.get("host"));
  if (!settings) return reply({ error: "Parent approval is unavailable." }, 404);
  if (!registrationOriginAllowed(request)) return reply({ error: "Open signup on INFIRALS." }, 403);
  let input;
  try { input = JSON.parse(await readRequestText(request, 8192)); }
  catch { return reply({ error: "Check the request and try again." }, 400); }

  const receipt = readKaiReceipt(request.cookies.get(kaiGuardianReceipt)?.value, settings.secret);
  try {
    const browser = request.cookies.get(guardianCookie)?.value;
    const admin = guardianAdmin();
    const current = await guardianStatus(admin, browser, "guardian");
    if (input?.action === "claim") {
      if (typeof input.token !== "string" || input.token.length < 8 || input.token.length > 4096) {
        return reply({ error: "This verification request is invalid." }, 400);
      }
      if (current?.status === "approved" || current?.status === "used") return reply({ status: current.status });
      if (current?.status === "pending" || current?.status === "review") return reply({ status: "pending" });
      const result = await claimKaiResult(settings.secret, input.token);
      if (!result || result.kind !== "challenge") return reply({ status: "review_needed" });
      const browser = guardianCaseKey(settings.secret, "browser", result.id);
      const response = reply({ status: "pending" });
      response.cookies.set(kaiGuardianReceipt, sealKaiReceipt({ ...result, expires: Date.now() + kaiGuardianLifetime * 1000 }, settings.secret), {
        httpOnly: true, secure: true, sameSite: "strict", path: resultPath, maxAge: kaiGuardianLifetime,
      });
      response.cookies.set(guardianCookie, browser, { httpOnly: true, secure: true, sameSite: "strict", path: "/auth", maxAge: kaiGuardianLifetime });
      return response;
    }
    if (input?.action !== "status") return reply({ error: "Choose an approval action." }, 400);
    if (current?.status === "approved" || current?.status === "used" || current?.status === "closed") return reply({ status: current.status });
    if (receipt?.kind !== "challenge" || (input.challengeId && input.challengeId !== receipt.id)
        || browser !== guardianCaseKey(settings.secret, "browser", receipt.id)) {
      return reply({ error: "Check approval in the browser where you started signup." }, 404);
    }
    const result = await kaiParentResult(settings.secret, receipt.id);
    if (result.status === "unavailable") return reply({ error: "Kai couldn’t confirm this request. Try again." }, 502);
    if (result.status !== "verified_parent") return reply({ status: result.status });
    const invite = guardianCaseKey(settings.secret, "invite", receipt.id);
    const teen = signupHash(browser);
    const { data: state, error } = await admin.rpc("guardian_prepare_kai_confirmation", {
      teen, invite: signupHash(invite), proof: result.proof, approver: signupHash(result.approver),
    });
    if (error || !["pending", "sent", "approved", "used", "closed"].includes(state)) throw new Error();
    if (state === "pending") {
      if (!await sendKaiParentConfirmation(settings, result.approver, invite, result.proof)) {
        return reply({ error: "We couldn’t send the signup email confirmation. Try again." }, 502);
      }
      const { data: sent, error: markError } = await admin.rpc("guardian_kai_confirmation_sent", { teen, proof: result.proof });
      if (markError || !sent) throw new Error();
      return reply({ status: "confirmation_sent" });
    }
    return reply({ status: state === "sent" ? "confirmation_sent" : state });
  } catch {
    return reply({ error: "Parent approval is temporarily unavailable. Try again." }, 503);
  }
}
