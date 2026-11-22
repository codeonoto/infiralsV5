import "server-only";
import { signupHash } from "./guardian-registration";

function origin(value: string | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    const loopback = ["localhost", "127.0.0.1"].includes(url.hostname);
    if (url.origin === value && (url.protocol === "https:" || (process.env.NODE_ENV === "development" && loopback && url.protocol === "http:"))) return url.origin;
  } catch { /* An incomplete provider configuration leaves manual review available. */ }
  return null;
}

function config() {
  const api = origin(process.env.INFIRALS_GUARDIAN_VERIFIER_ORIGIN);
  const webOrigin = process.env.INFIRALS_GUARDIAN_VERIFIER_WEB_ORIGIN;
  const web = webOrigin ? origin(webOrigin) : api;
  const site = origin(process.env.MEMBER_PROFILE_ORIGIN);
  const token = process.env.INFIRALS_GUARDIAN_VERIFIER_TOKEN;
  return api && web && site && token ? { api, web, site, token } : null;
}

export function guardianVerifierConfigured() { return Boolean(config()); }

export type GuardianVerification = { stage: "pending"; url?: string } | { stage: "manual" } |
  { stage: "verified"; evidence: string; emailDigest: string };

export async function guardianVerification(reference: string, start = false, requestOrigin?: string | null): Promise<GuardianVerification> {
  const settings = config();
  if (!settings) return { stage: "manual" };
  const localPreview = process.env.NODE_ENV === "development" && settings.site.startsWith("http://");
  const callback = new URL("/auth/guardian", (localPreview && origin(requestOrigin ?? undefined)) || settings.site);
  callback.searchParams.set("review", reference);
  const response = await fetch(`${settings.api}/guardian-sessions/${reference}`, {
    method: start ? "PUT" : "GET",
    headers: { Authorization: `Bearer ${settings.token}`, "Content-Type": "application/json" },
    body: start ? JSON.stringify({ returnUrl: callback.toString() }) : undefined,
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(5000),
  });
  if (response.status === 404 && !start) return { stage: "pending" };
  if (!response.ok) throw new Error("Guardian verification is unavailable");
  const result = await response.json();
  if (result?.reference !== reference) throw new Error("Guardian verification returned a different case");
  if (result.status === "verified" && result.adult === true && result.identityVerified === true && result.guardianAuthorityVerified === true
      && typeof result.evidenceReference === "string" && /^[A-Za-z0-9_-]{8,120}$/.test(result.evidenceReference)
      && typeof result.signupEmailDigest === "string" && /^[0-9a-f]{64}$/.test(result.signupEmailDigest)) {
    return { stage: "verified", evidence: `PV-${signupHash(`${settings.api}/${result.evidenceReference}`)}`, emailDigest: result.signupEmailDigest };
  }
  if (result.status === "pending") {
    if (!start) return { stage: "pending" };
    const url = new URL(result.url);
    if (url.origin === settings.web && !url.username && !url.password) return { stage: "pending", url: url.toString() };
    throw new Error("Guardian verification returned an unexpected link");
  }
  return { stage: "manual" };
}
