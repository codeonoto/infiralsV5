export type AuthMode = "login" | "signup" | "otp" | "reset";
export type AuthVerification = "email" | "signup" | "recovery";
export type AuthDraft = {
  mode: AuthMode;
  email: string;
  username: string;
  marketing: boolean;
  terms: boolean;
  verification: AuthVerification | null;
  recovering: boolean;
  cooldown: number;
  adultSignupMethod?: "email" | "google" | "discord";
  adultBirthdate?: string;
  signupReview?: "adult" | "teen";
  guardianRequestPending?: true;
};

export const authDraftKey = "infirals-auth-view-v1";
export const authDraftLifetime = 60 * 60 * 1000;

export function authMode(value: unknown): AuthMode {
  return value === "signup" || value === "otp" || value === "reset" ? value : "login";
}

// A draft restores UI only. Supabase still validates every code and session.
// Explicitly select fields so passwords, codes and CAPTCHA tokens are never saved.
export function serializeAuthDraft(draft: AuthDraft, now = Date.now()): string {
  return JSON.stringify({
    mode: draft.mode, email: draft.email, username: draft.username,
    marketing: draft.marketing, terms: draft.terms, verification: draft.verification,
    recovering: draft.recovering, cooldown: draft.cooldown,
    adultSignupMethod: draft.adultSignupMethod, adultBirthdate: draft.adultBirthdate, signupReview: draft.signupReview,
    guardianRequestPending: draft.guardianRequestPending, savedAt: now,
  });
}

export function readAuthDraft(raw: string | null, mode: AuthMode, now = Date.now()): AuthDraft | null {
  try {
    const draft = JSON.parse(raw || "null");
    if (!draft || draft.mode !== mode || !Number.isFinite(draft.savedAt) || draft.savedAt > now || now - draft.savedAt > authDraftLifetime) return null;
    const email = typeof draft.email === "string" ? draft.email.slice(0, 254) : "";
    const verification = email && (
      (mode === "signup" && draft.verification === "signup") ||
      (mode === "otp" && draft.verification === "email") ||
      (mode === "reset" && draft.verification === "recovery")
    ) ? draft.verification as AuthVerification : null;
    const method = draft.adultSignupMethod;
    const adultSignupMethod = mode === "signup" && (method === "email" || method === "google" || method === "discord")
      ? method as NonNullable<AuthDraft["adultSignupMethod"]> : undefined;
    const adultBirthdate = mode === "signup" && typeof draft.adultBirthdate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(draft.adultBirthdate)
      ? draft.adultBirthdate as string : undefined;
    const review = draft.signupReview;
    const signupReview = mode === "signup" && !verification && (review === "adult" || review === "teen")
      ? review as NonNullable<AuthDraft["signupReview"]> : undefined;
    return {
      mode, email, username: typeof draft.username === "string" ? draft.username.slice(0, 24) : "",
      marketing: draft.marketing === true, terms: draft.terms === true, verification,
      recovering: mode === "reset" && draft.recovering === true && !verification,
      cooldown: Number.isFinite(draft.cooldown) ? Math.min(draft.cooldown, now + 60000) : 0,
      ...(adultSignupMethod && { adultSignupMethod }),
      ...(adultBirthdate && { adultBirthdate }),
      ...(signupReview && { signupReview }),
      ...(adultSignupMethod && !signupReview && !verification && draft.guardianRequestPending === true && { guardianRequestPending: true as const }),
    };
  } catch { return null; }
}

export function setAuthView(mode: AuthMode) {
  const url = new URL(window.location.href);
  url.searchParams.set("view", mode);
  window.history.replaceState(window.history.state, "", url);
}
