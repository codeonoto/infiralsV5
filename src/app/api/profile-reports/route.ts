import { createHash } from "node:crypto";
import { studioOriginAllowed } from "@/lib/esports/studio-origin";
import { profileReportEmail, profileReportReasons } from "@/lib/member-profile/report-options";
import { readRequestText, RequestBodyError } from "@/lib/security/request-body.mjs";
import { brandEmail, emailFonts } from "../../../../workers/email/brand-email.mjs";

const publicOrigin = "https://infirals.in";
const usernamePattern = /^[a-z0-9][a-z0-9_]{2,23}$/;
const emailPattern = /^[^\s@<>",;:()\\[\]]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,63}$/i;
const uuidPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, character =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!,
);

function reply(result: Record<string, string>, status = 200) {
  return Response.json(result, { status, headers: { "Cache-Control": "no-store" } });
}

function reportingOrigin(request: Request) {
  const host = request.headers.get("host") ?? new URL(request.url).host;
  if (host === "infirals.in") return publicOrigin;
  if (/^(localhost|127\.0\.0\.1):\d+$/.test(host)) return `http://${host}`;
}

function textField(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: Request) {
  const origin = reportingOrigin(request);
  if (!origin || !studioOriginAllowed(request, origin)) {
    return reply({ error: "Open the report form on INFIRALS and try again." }, 403);
  }

  let input;
  try {
    input = JSON.parse(await readRequestText(request, 8192));
  } catch (error) {
    return reply({ error: "Check the report fields and try again." }, error instanceof RequestBodyError ? error.status : 400);
  }

  const username = textField(input?.username);
  const fullName = textField(input?.fullName);
  const email = textField(input?.email);
  const reason = textField(input?.reason);
  const details = textField(input?.details);
  const requestId = textField(input?.requestId);
  const token = textField(input?.token);

  if (!usernamePattern.test(username) || !uuidPattern.test(requestId)
    || !fullName || fullName.length > 120 || /[\r\n\u0000-\u001f]/.test(fullName)
    || email.length > 254 || !emailPattern.test(email)
    || !profileReportReasons.some(value => value === reason)
    || !details || details.length > 1000) {
    return reply({ error: "Enter your full name, a valid email, a reason and a short description." }, 400);
  }
  if (!token || token.length > 2048) {
    return reply({ error: "Complete the security check and try again." }, 403);
  }

  const secret = process.env.TURNSTILE_SECRET_KEY;
  const emailKey = process.env.RESEND_API_KEY;
  const unavailable = { error: `We couldn’t send the report. Try again or email ${profileReportEmail}.` };
  if (!secret || !emailKey) return reply(unavailable, 503);

  try {
    const verify = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    if (!verify.ok) return reply(unavailable, 503);
    const check = await verify.json();
    const submittedHostname = new URL(origin).hostname;
    if (check.success !== true || check.action !== "profile_report" || check.hostname !== submittedHostname) {
      return reply({ error: "The security check expired. Complete it again to send the report." }, 403);
    }

    const reference = requestId;
    const profileUrl = `${publicOrigin}/u/${username}`;
    const subject = `Profile report for @${username}`;
    const fields = [
      ["Reference", reference],
      ["Profile", profileUrl],
      ["Reason", reason],
      ["Reported by", fullName],
      ["Reply email", email],
      ["Description", details],
    ];
    const html = brandEmail({
      title: subject,
      preheader: "A visitor submitted a profile report on INFIRALS.",
      content: `<p style="margin:32px 0 16px;font:600 24px/1.2 ${emailFonts.body};">Profile report</p>` +
        fields.map(([label, value]) => `<p style="margin:0 0 16px;font:14px/1.5 ${emailFonts.body};"><strong>${label}</strong><br>${escapeHtml(value).replace(/\r?\n/g, "<br>")}</p>`).join(""),
    });
    const digest = createHash("sha256").update(JSON.stringify(fields)).digest("hex");
    const result = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${emailKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `profile-report/${digest}`,
      },
      body: JSON.stringify({
        from: "INFIRALS <updates@infirals.in>",
        to: [profileReportEmail],
        reply_to: email,
        subject,
        html,
        text: fields.map(([label, value]) => `${label}: ${value}`).join("\n\n"),
      }),
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
    if (!result.ok || typeof (await result.json()).id !== "string") return reply(unavailable, 503);
    return reply({ reference });
  } catch {
    return reply(unavailable, 503);
  }
}
