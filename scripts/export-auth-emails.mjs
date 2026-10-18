import { mkdir, writeFile } from 'node:fs/promises';
import { brandEmail, emailFonts as fonts } from '../workers/email/brand-email.mjs';
import { passwordEmailCondition, passwordEmailSubject } from '../src/lib/accounts/password-email.mjs';
import { deletionEmailCondition, deletionEmailCopy } from '../src/lib/accounts/deletion-email.mjs';
import {accountLifecycleEmail} from '../workers/email/account-lifecycle.mjs';

const p = text => `<p style="margin:0 0 18px;font-family:${fonts.body};font-size:16px;line-height:26px;color:#30302c;">${text}</p>`;
const button = (text, url) => `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#171715" style="border-radius:6px;"><a href="${url}" style="display:inline-block;padding:15px 24px;border:1px solid #171715;border-radius:6px;font-family:${fonts.body};font-size:15px;line-height:20px;color:#ffffff;text-decoration:none;font-weight:700;">${text}</a></td></tr></table>`;
// One continuous text node preserves the complete code when copied. CSS
// spacing adds visual digit slots without inserting spaces into the token.
const code = `<p style="margin:26px 0 10px;font-family:${fonts.mono};font-size:11px;line-height:18px;color:#62625c;letter-spacing:2px;font-weight:700;">YOUR ONE-TIME CODE</p><div style="margin:0 0 14px;"><code style="display:inline-block;max-width:100%;padding:9px 10px 9px 16px;border:1px solid #deddd6;border-radius:8px;background-color:#ffffff;font-family:'Courier New',monospace;font-size:30px;line-height:36px;letter-spacing:8px;font-weight:700;color:#171715;white-space:nowrap;">{{ .Token }}</code></div><p style="margin:0 0 26px;font-family:${fonts.body};font-size:13px;line-height:21px;color:#62625c;">Select the code, copy it, then paste it into the INFIRALS verification page. Never share your code.</p>`;
const templates = [
  ['confirm-sign-up', 'Verify your INFIRALS email', 'Verify your email.', 'Enter this code on the page where you started signing up for INFIRALS.', 'code'],
  ['magic-link-or-otp', 'Your INFIRALS sign-in code', 'Welcome back.', 'Enter this code on the INFIRALS sign-in page to access your account.', 'code'],
  ['reset-password', passwordEmailSubject, 'Reset your password.', 'Enter this code on the INFIRALS password recovery page. After verification, you can choose a new password.', 'code'],
  ['reauthentication', 'Confirm your INFIRALS account action', 'Confirm it’s you.', 'Enter this code on INFIRALS to confirm the account action you requested.', 'code'],
  ['invite-user', 'Your INFIRALS invitation', 'You’re invited.', 'You have been invited to create an INFIRALS account. Use the button below to accept your invitation.', 'invite'],
  ['change-email-address', 'Confirm your INFIRALS email change', 'Confirm your email change.', 'A request was made to change the email address on your INFIRALS account. Use the button below to confirm this address.', 'change'],
  ['password-changed', 'Your INFIRALS password changed', 'Your password changed.', 'The password for your INFIRALS account was changed.', 'security'],
  ['email-address-changed', 'Your INFIRALS email address changed', 'Your email address changed.', 'The email address on your INFIRALS account was changed.', 'security'],
  ['phone-number-changed', 'Your INFIRALS phone number changed', 'Your phone number changed.', 'The phone number on your INFIRALS account was changed.', 'security'],
  ['sign-in-method-linked', 'A sign-in method was linked to INFIRALS', 'A sign-in method was linked.', 'Your {{ .Provider }} account was connected as a sign-in method for your INFIRALS account.', 'security'],
  ['sign-in-method-removed', 'A sign-in method was removed from INFIRALS', 'A sign-in method was removed.', 'Your {{ .Provider }} account was disconnected as a sign-in method for your INFIRALS account. This does not delete your account with that provider.', 'security'],
  ['mfa-method-added', 'A verification method was added to INFIRALS', 'A verification method was added.', 'A verification method was added to your INFIRALS account.', 'security'],
  ['mfa-method-removed', 'A verification method was removed from INFIRALS', 'A verification method was removed.', 'A verification method was removed from your INFIRALS account.', 'security'],
];
await mkdir('docs/accounts/emails', { recursive: true });
const manifest = [];
for (const [id, subject, title, description, kind] of templates) {
  const label = kind === 'security' ? 'ACCOUNT SECURITY' : 'YOUR INFIRALS ACCOUNT';
  let content = `<p style="margin:38px 0 12px;font-family:${fonts.mono};font-size:11px;line-height:18px;color:#62625c;letter-spacing:2px;font-weight:700;">${label}</p><h1 style="margin:0 0 22px;font-family:${fonts.display};font-size:32px;line-height:38px;color:#171715;font-weight:700;text-transform:uppercase;">${title}</h1>${p(description)}`;
  if (kind === 'code') content += code + p('This code expires in 10 minutes. If you didn’t request it, you can ignore this email.');
  else if (kind === 'invite' || kind === 'change') content += button(kind === 'invite' ? 'Accept invitation' : 'Confirm email address', '{{ .ConfirmationURL }}') + '<div style="height:24px;"></div>' + p('If you didn’t request this, do not use the button. Contact help@infirals.in if you need assistance.');
  else content += p('If this was you, no further action is needed. If you don’t recognise this change, visit INFIRALS directly to review your account and contact help@infirals.in.') + button('Visit INFIRALS', 'https://infirals.in/auth');
  let html = brandEmail({title:subject, preheader:description, content});
  let savedSubject = subject;
  if (id === 'magic-link-or-otp') {
    const conditional = (field, fallback) => `{{ if ${deletionEmailCondition('schedule')} }}${deletionEmailCopy.schedule[field]}{{ else if ${deletionEmailCondition('delete_now')} }}${deletionEmailCopy.delete_now[field]}{{ else }}${fallback}{{ end }}`;
    html = html.replaceAll(title,conditional('title',title)).replaceAll(description,conditional('description',description));
    // Supabase limits the unrendered subject to 255 characters. Keep the
    // shared OTP subject neutral; the heading and preheader name the action.
    savedSubject = 'Your INFIRALS verification code';
    html = html.replace(`<title>${subject}</title>`,`<title>${savedSubject}</title>`);
    for (const intent of ['schedule','delete_now']) {
      const copy = deletionEmailCopy[intent];
      const preview = brandEmail({title:copy.subject,preheader:copy.description,content:content.replaceAll(title,copy.title).replaceAll(description,copy.description)}).replaceAll('{{ .Token }}','53420918');
      await writeFile(`docs/accounts/emails/deletion-${intent}-preview.html`,preview+'\n');
    }
  }
  if (id === 'reset-password') {
    const firstTitle = 'Set your first password.';
    const firstDescription = 'Add a password to your INFIRALS account to sign in with your email address. Enter this code in the password setup window, then save your first password.';
    const changeTitle = 'Change your password.';
    const changeDescription = 'Enter this code in the INFIRALS password settings window to confirm your password change.';
    const conditional = (first, change, fallback) => `{{ if ${passwordEmailCondition('add')} }}${first}{{ else if ${passwordEmailCondition('change')} }}${change}{{ else }}${fallback}{{ end }}`;
    savedSubject = 'Your INFIRALS password verification code';
    // Body and preheader distinguish setup, changes and recovery.
    html = html.replaceAll(title, conditional(firstTitle, changeTitle, title)).replaceAll(description, conditional(firstDescription, changeDescription, description));
    const firstHtml = brandEmail({title:'Set your first INFIRALS password', preheader:firstDescription, content:content.replaceAll(title,firstTitle).replaceAll(description,firstDescription)});
    await writeFile('docs/accounts/emails/set-first-password.html', firstHtml + '\n');
    await writeFile('docs/accounts/emails/set-first-password-preview.html', firstHtml.replaceAll('{{ .Token }}', '53420918') + '\n');
    await writeFile('docs/accounts/emails/change-password-preview.html', brandEmail({title:'Change your INFIRALS password', preheader:changeDescription, content:content.replaceAll(title,changeTitle).replaceAll(description,changeDescription)}).replaceAll('{{ .Token }}','53420918') + '\n');
  }
  await writeFile(`docs/accounts/emails/${id}.html`, html + '\n');
  const previewHtml = ['reset-password','magic-link-or-otp'].includes(id) ? brandEmail({title:subject,preheader:description,content}) : html;
  await writeFile(`docs/accounts/emails/${id}-preview.html`, previewHtml.replaceAll('{{ .Token }}', '53420918').replaceAll('{{ .ConfirmationURL }}', '#preview-only') + '\n');
  manifest.push({id, subject:savedSubject, kind});
}
await writeFile('docs/accounts/emails/manifest.json', JSON.stringify(manifest, null, 2) + '\n');
for(const kind of ['scheduled','cancelled','deleted']) {
  const message=accountLifecycleEmail(kind,{dueAt:'2026-10-18T12:00:00Z'});
  await writeFile(`docs/accounts/emails/account-${kind}-preview.html`,message.html+'\n');
}
console.log(`Exported ${templates.length} templates and previews. Sample codes are inactive.`);
