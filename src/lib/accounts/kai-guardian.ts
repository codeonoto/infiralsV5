import "server-only";
import { createHmac } from "node:crypto";
import { brandEmail, emailFonts } from "../../../workers/email/brand-email.mjs";
import { getKaiChallenge, getKaiSession, validKaiId } from "./kai-preview";
import { signupHash, teenSignupConfigured } from "./guardian-registration";

export const kaiGuardianPath = "/auth/guardian/kai";
export const kaiConfirmPath = "/auth/guardian/kai-confirm";
export const kaiGuardianReceipt = "infirals_kai_guardian";
export const kaiGuardianLifetime = 48 * 60 * 60;

export function kaiGuardianConfig(host: string | null) {
  if (process.env.INFIRALS_KAI_GUARDIAN_BINDING !== "true" || !teenSignupConfigured()) return null;
  const key = process.env.INFIRALS_KAI_PUBLISHABLE_KEY?.trim();
  const secret = process.env.INFIRALS_KAI_SECRET_KEY?.trim();
  const mailKey = process.env.RESEND_API_KEY?.trim();
  const origin = process.env.MEMBER_PROFILE_ORIGIN;
  if (!key || !/^kgp_live_[A-Za-z0-9_-]+$/.test(key) || !secret || !/^kgs_live_[A-Za-z0-9_-]+$/.test(secret) || !mailKey) return null;
  try {
    const site = new URL(origin ?? "");
    if (site.protocol === "https:" && site.origin === origin && site.host === host) return { key, secret, mailKey, origin };
  } catch { /* An incomplete setup leaves verified parent signup unavailable. */ }
  return null;
}

export function signupEmail(value: unknown) {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) ? email : null;
}

export function guardianCaseKey(secret: string, use: "browser" | "invite" | "withdraw", value: string) {
  return createHmac("sha256", secret).update(`infirals-kai-guardian:${use}:${value}`).digest("hex");
}

export async function kaiParentResult(secret: string, id: string) {
  const challenge = await getKaiChallenge(secret, id);
  if (!challenge) return { status: "unavailable" } as const;
  if (challenge.status === "FAIL" || challenge.status === "EXPIRED") return { status: "closed" } as const;
  if (challenge.status !== "PASS") return { status: "pending" } as const;
  const approver = signupEmail(challenge.approverEmail);
  if (challenge.type !== "CHALLENGE_PARENTAL_CONSENT" || !approver || !validKaiId(challenge.sessionId)) {
    return { status: "review_needed" } as const;
  }
  const session = await getKaiSession(secret, challenge.sessionId);
  if (!session || session.sessionId !== challenge.sessionId || session.jurisdiction !== "IN"
      || !["DIGITAL_MINOR", "DIGITAL_YOUTH"].includes(session.ageStatus)) return { status: "review_needed" } as const;
  return { status: "verified_parent", approver, proof: signupHash(`kai-parental-consent:${id}`) } as const;
}

export async function sendKaiParentConfirmation(settings: NonNullable<ReturnType<typeof kaiGuardianConfig>>, to: string, invite: string, proof: string) {
  const link = new URL(kaiConfirmPath, settings.origin);
  link.hash = new URLSearchParams({ key: invite }).toString();
  const subject = "Confirm your teen’s INFIRALS signup email";
  const preheader = "Choose the email your teen will use to create their private INFIRALS account.";
  const content = `<h1 style="margin:38px 0 14px;font-family:${emailFonts.display};font-size:32px;line-height:38px;color:#171715;">Confirm their signup email</h1>
<p style="margin:0 0 20px;font-family:${emailFonts.body};font-size:16px;line-height:26px;color:#30302c;">${preheader} This link expires in 48 hours.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 20px"><tr><td bgcolor="#ebcc26" style="padding:12px 18px;border-radius:8px"><a href="${link.href}" style="font-family:${emailFonts.body};font-size:16px;color:#171715;font-weight:700;">Confirm signup email</a></td></tr></table>`;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(9_000),
    headers: { Authorization: `Bearer ${settings.mailKey}`, "Content-Type": "application/json", "Idempotency-Key": `infirals-kai-parent-${proof}` },
    body: JSON.stringify({
      from: "INFIRALS <updates@infirals.in>", reply_to: "help@infirals.in", to: [to], subject,
      html: brandEmail({ title: subject, preheader, content }),
      text: `${preheader}\n\n${link.href}\n\nThis link expires in 48 hours.`,
    }),
  });
  await response.body?.cancel();
  return response.ok;
}
