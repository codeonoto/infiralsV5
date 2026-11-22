import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

const kaiTestApi = "https://kai-api.test.k-id.com/api/v1";
const kaiLiveApi = "https://kai-api.k-id.com/api/v1";
const resultId = /^[A-Za-z0-9_-]{8,128}$/;
export const kaiReceiptLifetime = 15 * 60;
export const kaiPreviewOrigin = "http://localhost:3001";

type KaiReceipt = { kind: "challenge" | "session"; id: string; expires: number };

export function kaiPreviewAvailable(host: string | null) {
  return kaiLocalReview(host) || (process.env.NODE_ENV === "development" && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host ?? ""));
}

export function kaiLocalReview(host: string | null) {
  return process.env.INFIRALS_KAI_LOCAL_REVIEW === "true" && /^(localhost|127\.0\.0\.1):3001$/.test(host ?? "");
}

export function kaiPreviewKey() {
  const key = process.env.INFIRALS_KAI_PREVIEW_KEY?.trim();
  return key && /^kgp_test_[A-Za-z0-9_-]+$/.test(key) ? key : undefined;
}

export function kaiTestSecret() {
  const key = process.env.INFIRALS_KAI_TEST_SECRET_KEY?.trim();
  return key && /^kgs_test_[A-Za-z0-9_-]+$/.test(key) ? key : undefined;
}

function signature(payload: string, secret: string) {
  return createHmac("sha256", secret).update(`infirals-kai-preview:${payload}`).digest("base64url");
}

export function sealKaiReceipt(receipt: KaiReceipt, secret: string) {
  const payload = Buffer.from(JSON.stringify(receipt)).toString("base64url");
  return `${payload}.${signature(payload, secret)}`;
}

export function readKaiReceipt(value: string | undefined, secret: string): KaiReceipt | null {
  if (!value || !/^[A-Za-z0-9_-]{10,384}\.[A-Za-z0-9_-]{43}$/.test(value)) return null;
  const [payload, mac] = value.split(".");
  if (!timingSafeEqual(Buffer.from(mac), Buffer.from(signature(payload, secret)))) return null;
  try {
    const receipt = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if ((receipt.kind === "challenge" || receipt.kind === "session") && typeof receipt.id === "string"
      && resultId.test(receipt.id) && Number.isSafeInteger(receipt.expires) && receipt.expires > Date.now()) return receipt;
  } catch { /* Ignore missing, expired or invalid test receipts. */ }
  return null;
}

async function kaiRequest(path: string, secret: string, claimToken?: string) {
  const api = secret.startsWith("kgs_test_") ? kaiTestApi : kaiLiveApi;
  const response = await fetch(`${api}${path}`, {
    method: claimToken ? "POST" : "GET",
    headers: { Authorization: `Bearer ${secret}`, ...(claimToken && { "Content-Type": "application/json" }) },
    body: claimToken ? JSON.stringify({ claimToken }) : undefined,
    signal: AbortSignal.timeout(8000), cache: "no-store", redirect: "error",
  });
  return response.ok ? response.json() : null;
}

export async function claimKaiResult(secret: string, token: string): Promise<KaiReceipt | null> {
  const result = await kaiRequest("/client/claim", secret, token);
  const kind = result?.type === "challenge" ? "challenge" : result?.type === "session" ? "session" : null;
  const id = kind === "challenge" ? result?.challengeId : result?.sessionId;
  if (!kind || typeof id !== "string" || !resultId.test(id)) return null;
  return { kind, id, expires: Date.now() + kaiReceiptLifetime * 1000 };
}

export async function getKaiChallenge(secret: string, id: string) {
  return kaiRequest(`/challenge/get-status?${new URLSearchParams({ challengeId: id })}`, secret);
}

export async function getKaiSession(secret: string, id: string) {
  return kaiRequest(`/session/get?${new URLSearchParams({ sessionId: id })}`, secret);
}

export async function checkKaiTestResult(secret: string, receipt: KaiReceipt) {
  if (receipt.kind === "session") return "session";
  const result = await getKaiChallenge(secret, receipt.id);
  if (!result) return "unavailable";
  if (result.status === "PASS" && typeof result.sessionId === "string" && resultId.test(result.sessionId)) return "approved";
  if (result.status === "FAIL" || result.status === "EXPIRED") return "closed";
  return "pending";
}

export function validKaiId(id: unknown): id is string {
  return typeof id === "string" && resultId.test(id);
}
