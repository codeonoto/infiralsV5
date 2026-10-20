import { brandEmail } from "../../../../workers/email/brand-email.mjs";

// C1 rendering only. No provider, transport, auth or persistence integration.
export type GuideRequestEmail = {
  name: string;
  email: string;
  username?: string;
  topic: string;
  title: string;
  description: string;
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);
}

export function renderGuideRequestEmail(request: GuideRequestEmail) {
  const profile = request.username && /^[a-zA-Z0-9_]{3,32}$/.test(request.username)
    ? `https://infirals.in/u/${encodeURIComponent(request.username)}` : null;
  const text = (value: string) => escapeHtml(value);
  const row = (label: string, value: string) => `<tr><td style="padding:14px 0;border-bottom:1px solid #dfe7dc;"><p style="margin:0 0 5px;font-size:11px;color:#56655f;">${label}</p><p style="margin:0;font-size:15px;line-height:24px;color:#273d37;">${value}</p></td></tr>`;
  const content = `<p style="margin:0 0 14px;color:#255b56;font-size:11px;font-weight:700;letter-spacing:1px;">GUIDE REQUEST</p>
<h1 style="margin:0 0 13px;color:#273d37;font-size:28px;line-height:35px;">${text(request.title)}</h1>
<p style="margin:0 0 22px;color:#56655f;font-size:14px;line-height:23px;">${text(request.name)} suggested a guide in ${text(request.topic)}.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${row("Member", text(request.name))}${row("Account email", text(request.email))}${row("Profile", profile ? `<a href="${profile}" style="color:#255b56;text-decoration:underline;">${profile}</a>` : "infirals.in/u/[username]<br>Member profile link will appear here after sign-in")}${row("Topic", text(request.topic))}
</table>
<h2 style="margin:27px 0 12px;color:#273d37;font-size:18px;">What they need help with</h2>
<p style="margin:0;padding:19px;background:#edf3e9;border:1px solid #d7e2d2;border-radius:13px;color:#273d37;font-size:14px;line-height:24px;overflow-wrap:anywhere;">${text(request.description).replace(/\r?\n/g, "<br>")}</p>
<p style="margin:25px 0 0;color:#56655f;font-size:12px;line-height:20px;">Design preview only. No request was sent. Proposed inbox: ideas@infirals.in.</p>`;
  return brandEmail({ title: "Guide request preview", preheader: "Design preview only. No request was sent.", content })
    .replaceAll("#f8f7f3", "#fffdf7");
}
