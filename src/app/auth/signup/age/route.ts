import { NextResponse, type NextRequest } from "next/server";
import { accountsEnabled } from "@/lib/accounts";
import { guardianRegistrationConfigured, registrationOriginAllowed, signupHash, validRegistrationCaptcha } from "@/lib/accounts/guardian-registration";
import { adultKaiConfig, checkAdultKaiReceipt, kaiAdultCookie, kaiAdultLifetime, localTurnstileSecretKey, readAdultKaiReceipt, sealAdultKaiReceipt, validAdultBirthdate, type AdultKaiReceipt } from "@/lib/accounts/kai-adult";
import { claimKaiResult } from "@/lib/accounts/kai-preview";
import { readRequestText } from "@/lib/security/request-body.mjs";

function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } });
}

export async function POST(request: NextRequest) {
  const config = adultKaiConfig(request.headers.get("host"));
  if (!accountsEnabled() || !config || (!config.reviewOnly && !guardianRegistrationConfigured())) {
    return reply({ error: "Age verification is unavailable." }, 404);
  }
  if (!registrationOriginAllowed(request)) return reply({ error: "Open signup on INFIRALS." }, 403);
  if (!config.secret || !config.key) return reply({ error: "Age verification is temporarily unavailable." }, 503);
  const secret = config.secret;
  let input;
  try { input = JSON.parse(await readRequestText(request, 8192)); }
  catch { return reply({ error: "Check the request and try again." }, 400); }
  const dob = input?.dob;
  if (!validAdultBirthdate(dob)) return reply({ error: "Enter a date of birth that meets the 18+ requirement." }, 400);

  function withReceipt(receipt: AdultKaiReceipt, status: string) {
    const response = reply({
      status,
      ...(receipt.kind === "session" && { sessionId: receipt.id }),
      ...(receipt.kind === "challenge" && { challengeId: receipt.id }),
    });
    response.cookies.set(kaiAdultCookie, sealAdultKaiReceipt(receipt, secret), {
      path: "/auth/signup", httpOnly: true, sameSite: "strict",
      secure: !config?.reviewOnly && process.env.NODE_ENV === "production",
      maxAge: Math.max(0, Math.floor((receipt.startedAt + kaiAdultLifetime * 1000 - Date.now()) / 1000)),
    });
    return response;
  }

  const receipt = readAdultKaiReceipt(request.cookies.get(kaiAdultCookie)?.value, dob, secret);
  try {
    if (input.action === "begin") {
      if (!await validRegistrationCaptcha(input.captchaToken, config.reviewOnly ? localTurnstileSecretKey : undefined)) {
        return reply({ error: "Complete the security check and try again." }, 403);
      }
      return withReceipt({ startedAt: Date.now(), birthdateHash: signupHash(dob) }, "started");
    }
    if (input.action === "status" && !receipt) return reply({ status: "ready" });
    if (!receipt) return reply({ error: "Your check expired. Start a new age check." }, 409);
    if (input.action === "claim") {
      if (typeof input.token !== "string" || input.token.length < 8 || input.token.length > 4096) {
        return reply({ error: "The verification request is invalid." }, 400);
      }
      if (!receipt.kind) {
        const result = await claimKaiResult(secret, input.token);
        if (!result) return reply({ error: "Couldn’t confirm this Kai session. Start a new check." }, 409);
        return withReceipt({ ...receipt, kind: result.kind, id: result.id }, result.kind === "session" ? "verification_needed" : "pending");
      }
    } else if (input.action !== "status") {
      return reply({ error: "Choose an age verification action." }, 400);
    }
    const result = await checkAdultKaiReceipt(receipt, secret);
    if (result.status === "unavailable") return reply({ error: "Couldn’t confirm your latest status. Try again." }, 502);
    return withReceipt(result.receipt, result.status);
  } catch {
    return reply({ error: "Age verification is temporarily unavailable. Try again." }, 503);
  }
}
