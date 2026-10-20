// Shared by the live sender and the Resend draft exporter. Inline styles and
// presentation tables keep the message independent of the website's CSS.
const sans = 'Arial,Helvetica,sans-serif';
const display = "'IBM Plex Sans Condensed','Arial Narrow',Arial,Helvetica,sans-serif";
const mono = "'IBM Plex Mono','Courier New',monospace";

function icon(name, size = 22) {
  return `<img src="https://notifications.infirals.in/assets/email/v1/${name}.png" alt="" width="${size}" height="${size}" border="0" style="display:block;">`;
}

function bullet(name, title, body) {
  return `<tr><td width="34" valign="top" style="padding-top:2px;padding-bottom:22px;">${icon(name)}</td><td valign="top" style="padding-bottom:22px;"><p style="margin-top:0;margin-bottom:6px;font-family:${display};font-size:18px;line-height:25px;color:#171715;font-weight:700;">${title}</p><p style="margin-top:0;margin-bottom:0;font-family:${sans};font-size:14px;line-height:23px;color:#62625c;">${body}</p></td></tr>`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

export function confirmationEmail(confirmUrl, unsubscribeUrl, productName = 'INFIRALS') {
  const product = escapeHtml(productName);
  const confirm = escapeHtml(confirmUrl);
  const unsubscribe = escapeHtml(unsubscribeUrl);
  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><meta http-equiv="X-UA-Compatible" content="IE=edge"><title>Confirm your ${product} launch updates</title></head>
<body style="margin-top:0;margin-right:0;margin-bottom:0;margin-left:0;background-color:#ffffff;">
<span style="display:none;visibility:hidden;mso-hide:all;font-family:${sans};font-size:1px;line-height:1px;color:#ffffff;max-height:0;max-width:0;overflow:hidden;">One last step: confirm your email for ${product} launch updates. This link expires in 24 hours.</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#ffffff;"><tr><td align="center" bgcolor="#ffffff" style="padding-top:32px;padding-right:12px;padding-bottom:32px;padding-left:12px;">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">
<tr><td bgcolor="#f8f7f3" style="background-color:#f8f7f3;padding-top:36px;padding-right:28px;padding-bottom:40px;padding-left:28px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="42" valign="middle"><a href="https://infirals.in" style="font-family:${sans};font-size:16px;line-height:24px;color:#171715;"><img src="https://infirals.in/assets/brand/infirals-logo.png" alt="INFIRALS home" width="42" height="42" border="0" style="display:block;border-radius:6px;"></a></td><td valign="middle" style="padding-left:12px;font-family:${sans};font-size:23px;line-height:28px;color:#171715;font-weight:800;letter-spacing:1px;">INFIRALS</td></tr></table>
<p style="margin-top:38px;margin-bottom:12px;font-family:${mono};font-size:11px;line-height:18px;color:#62625c;letter-spacing:2px;font-weight:700;">LAUNCH UPDATES</p>
<h1 style="margin-top:0;margin-bottom:22px;font-family:${display};font-size:32px;line-height:38px;color:#171715;font-weight:700;text-transform:uppercase;">A little closer to what’s next.</h1>
<p style="margin-top:0;margin-bottom:18px;font-family:${sans};font-size:16px;line-height:26px;color:#30302c;">Thanks for your interest in ${product}. Confirm your email to receive launch announcements for Store, xStudio and xSkills.</p>
<p style="margin-top:0;margin-bottom:26px;font-family:${sans};font-size:16px;line-height:26px;color:#30302c;">These are still in the works. We’ll let you know when there’s something ready to share.</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#171715" style="background-color:#171715;border-radius:6px;text-align:center;"><a href="${confirm}" style="display:inline-block;box-sizing:border-box;padding-top:15px;padding-right:24px;padding-bottom:15px;padding-left:24px;border-top-width:1px;border-right-width:1px;border-bottom-width:1px;border-left-width:1px;border-style:solid;border-color:#171715;border-radius:6px;font-family:${sans};font-size:15px;line-height:20px;color:#ffffff;text-decoration:none;font-weight:700;mso-padding-alt:0;"><!--[if mso]><i style="mso-font-width:150%;mso-text-raise:22pt;">&nbsp;</i><![endif]-->Confirm my email<!--[if mso]><i style="mso-font-width:150%;">&nbsp;</i><![endif]--></a></td></tr></table>
<p style="margin-top:16px;margin-bottom:36px;font-family:${sans};font-size:13px;line-height:21px;color:#62625c;">This confirmation link expires in 24 hours.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="border-top-width:1px;border-top-style:solid;border-top-color:#deddd6;padding-top:28px;">
<h2 style="margin-top:0;margin-bottom:22px;font-family:${display};font-size:24px;line-height:30px;color:#171715;font-weight:700;text-transform:uppercase;">What happens next</h2>
<table role="list" aria-label="What happens next" width="100%" cellpadding="0" cellspacing="0" border="0">
${bullet('check-circle', 'Confirm, then you’re on the list.', 'The button opens a page where you can confirm your request. You’ll only be subscribed after that step.')}
${bullet('bell-simple', 'Updates when there’s news.', 'No launch date has been announced yet. You can unsubscribe whenever you like.')}
</table>
<p style="margin-top:0;margin-bottom:0;font-family:${sans};font-size:13px;line-height:22px;color:#62625c;">Didn’t request this? You can ignore this email. You won’t be added to the confirmed list.</p>
</td></tr></table>
</td></tr>
<tr><td bgcolor="#171715" style="background-color:#171715;padding-top:32px;padding-right:28px;padding-bottom:32px;padding-left:28px;">
<p style="margin-top:0;margin-bottom:10px;font-family:${sans};font-size:20px;line-height:26px;color:#fff100;letter-spacing:1px;font-weight:800;">INFIRALS</p>
<p style="margin-top:0;margin-bottom:24px;font-family:${sans};font-size:13px;line-height:21px;color:#c4c4b9;">Different paths. One connected community.</p>
<p style="margin-top:0;margin-bottom:18px;font-family:${sans};font-size:12px;line-height:24px;color:#c4c4b9;"><a href="https://discord.gg/J2ZNqmz6Wa" style="font-family:${sans};font-size:12px;line-height:24px;color:#e8e8df;text-decoration:underline;">Discord</a> &nbsp;·&nbsp; <a href="https://www.instagram.com/infirals/" style="font-family:${sans};font-size:12px;line-height:24px;color:#e8e8df;text-decoration:underline;">Instagram</a> &nbsp;·&nbsp; <a href="https://www.youtube.com/@infirals" style="font-family:${sans};font-size:12px;line-height:24px;color:#e8e8df;text-decoration:underline;">YouTube</a> &nbsp;·&nbsp; <a href="https://www.linkedin.com/company/infirals/" style="font-family:${sans};font-size:12px;line-height:24px;color:#e8e8df;text-decoration:underline;">LinkedIn</a></p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="border-top-width:1px;border-top-style:solid;border-top-color:#41413a;padding-top:18px;">
<p style="margin-top:0;margin-bottom:10px;font-family:${sans};font-size:12px;line-height:22px;color:#c4c4b9;"><a href="https://infirals.in" style="font-family:${sans};font-size:12px;line-height:22px;color:#e8e8df;text-decoration:underline;">infirals.in</a><br>Questions? <a href="mailto:help@infirals.in" style="font-family:${sans};font-size:12px;line-height:22px;color:#e8e8df;text-decoration:underline;">help@infirals.in</a></p>
<p style="margin-top:0;margin-bottom:0;font-family:${sans};font-size:12px;line-height:22px;color:#c4c4b9;"><a href="${unsubscribe}" style="font-family:${sans};font-size:12px;line-height:22px;color:#c4c4b9;text-decoration:underline;">Cancel request / unsubscribe</a> &nbsp;·&nbsp; <a href="https://infirals.in/privacy" style="font-family:${sans};font-size:12px;line-height:22px;color:#c4c4b9;text-decoration:underline;">Privacy &amp; cookies</a></p>
</td></tr></table>
</td></tr></table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>`;
  const text = `INFIRALS\n\nA little closer to what’s next.\n\nThanks for your interest in ${productName}. Confirm your email to receive launch announcements for Store, xStudio and xSkills.\nThese are still in the works. We’ll let you know when there’s something ready to share.\n\nConfirm my email: ${confirmUrl}\nThis confirmation link expires in 24 hours. The button opens a page where you can confirm your request. You’ll only be subscribed after that step.\n\nNo launch date has been announced yet. You can unsubscribe whenever you like. If you didn’t request this, ignore this email; you won’t be added to the confirmed list.\n\nDifferent paths. One connected community.\nhttps://infirals.in\nQuestions? help@infirals.in\nCancel request / unsubscribe: ${unsubscribeUrl}\nPrivacy & cookies: https://infirals.in/privacy\nInstagram: https://www.instagram.com/infirals/\nYouTube: https://www.youtube.com/@infirals\nLinkedIn: https://www.linkedin.com/company/infirals/\nDiscord: https://discord.gg/J2ZNqmz6Wa`;
  return { html, text };
}
