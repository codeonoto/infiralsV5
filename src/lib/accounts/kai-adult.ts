import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { getKaiChallenge, getKaiSession, kaiLocalReview, kaiPreviewKey, kaiTestSecret, validKaiId } from "./kai-preview";
import { signupHash } from "./guardian-registration";
import { registrationDate, under18AtRegistration, validBirthdate } from "./profile";

export const kaiAdultCookie = "infirals_kai_adult";
export const kaiAdultLifetime = 60 * 60;
export const localTurnstileSiteKey = "1x00000000000000000000AA";
export const localTurnstileSecretKey = "1x0000000000000000000000000000000AA";

export type AdultKaiReceipt = {
  startedAt: number;
  birthdateHash: string;
  kind?: "session" | "challenge";
  id?: string;
  approvedAt?: number;
};

export function kaiAdultRequired() {
  return process.env.INFIRALS_KAI_ADULT_VERIFICATION === "true";
}

export function adultKaiConfig(host: string | null) {
  if (kaiLocalReview(host)) return { key: kaiPreviewKey(), secret: kaiTestSecret(), reviewOnly: true };
  if (!kaiAdultRequired()) return null;
  const key = process.env.INFIRALS_KAI_PUBLISHABLE_KEY?.trim();
  const secret = process.env.INFIRALS_KAI_SECRET_KEY?.trim();
  return {
    key: key && /^kgp_live_[A-Za-z0-9_-]+$/.test(key) ? key : undefined,
    secret: secret && /^kgs_live_[A-Za-z0-9_-]+$/.test(secret) ? secret : undefined,
    reviewOnly: false,
  };
}

export function validAdultBirthdate(dob: unknown): dob is string {
  const today = registrationDate();
  return typeof dob === "string" && validBirthdate(dob, today) && !under18AtRegistration(dob, today);
}

function mac(payload: string, key: string) {
  return createHmac("sha256", key).update(`infirals-adult-signup:${payload}`).digest("base64url");
}

export function sealAdultKaiReceipt(receipt: AdultKaiReceipt, secret: string) {
  const payload = Buffer.from(JSON.stringify(receipt)).toString("base64url");
  return `${payload}.${mac(payload, secret)}`;
}

export function readAdultKaiReceipt(value: string | undefined, dob: string, secret: string): AdultKaiReceipt | null {
  if (!value || !/^[A-Za-z0-9_-]{10,512}\.[A-Za-z0-9_-]{43}$/.test(value)) return null;
  const [payload, signature] = value.split(".");
  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(mac(payload, secret)))) return null;
  try {
    const receipt: AdultKaiReceipt = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    const now = Date.now();
    if (receipt.birthdateHash !== signupHash(dob) || !Number.isSafeInteger(receipt.startedAt) || receipt.startedAt > now
        || now - receipt.startedAt > kaiAdultLifetime * 1000) return null;
    if (receipt.kind !== undefined && (!(receipt.kind === "session" || receipt.kind === "challenge") || !validKaiId(receipt.id))) return null;
    if (receipt.approvedAt !== undefined && (!Number.isSafeInteger(receipt.approvedAt) || receipt.approvedAt < receipt.startedAt
        || receipt.approvedAt > now || receipt.kind !== "session")) return null;
    return receipt;
  } catch { return null; }
}

export function adultSignupEvidence(value: string | undefined, dob: unknown, host: string | null) {
  const config = adultKaiConfig(host);
  if (!config?.secret || config.reviewOnly || !validAdultBirthdate(dob)) return null;
  const receipt = readAdultKaiReceipt(value, dob, config.secret);
  return receipt?.approvedAt && Date.now() - receipt.approvedAt < 15 * 60 * 1000 && receipt.id
    ? signupHash(`kai-age-verification:${receipt.id}`) : null;
}

export async function checkAdultKaiReceipt(receipt: AdultKaiReceipt, secret: string) {
  if (!receipt.id || !receipt.kind) return { status: "started", receipt } as const;
  let sessionId = receipt.id;
  if (receipt.kind === "challenge") {
    const challenge = await getKaiChallenge(secret, receipt.id);
    if (!challenge) return { status: "unavailable", receipt } as const;
    if (challenge.status === "FAIL" || challenge.status === "EXPIRED") return { status: "closed", receipt } as const;
    if (challenge.status !== "PASS" || !validKaiId(challenge.sessionId)) return { status: "pending", receipt } as const;
    sessionId = challenge.sessionId;
  }
  const session = await getKaiSession(secret, sessionId);
  if (!session || session.sessionId !== sessionId || session.jurisdiction !== "IN") return { status: "unavailable", receipt } as const;
  const verified = session.ageVerification;
  const verifiedAt = Date.parse(verified?.verifiedAt ?? "");
  const next: AdultKaiReceipt = { ...receipt, kind: "session", id: sessionId, approvedAt: undefined };
  if (!Number.isInteger(verified?.verifiedAge) || !Number.isFinite(verifiedAt)
      || verifiedAt < receipt.startedAt - 5_000 || verifiedAt > Date.now() + 5_000) return { status: "verification_needed", receipt: next } as const;
  if (verified.verifiedAge < 18) return { status: "closed", receipt: next } as const;
  return { status: "approved", receipt: { ...next, approvedAt: Date.now() } } as const;
}
