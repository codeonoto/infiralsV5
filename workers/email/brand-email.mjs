import { confirmationEmail } from '../notifications/confirmation-email.mjs';

// The approved launch email is the source of truth for all email chrome.
// Keep markup inline and table-based for email clients; never add scripts.
const reference = confirmationEmail('__CONFIRM__', '__UNSUBSCRIBE__').html;
const contentStart = reference.indexOf('<p style="margin-top:38px');
const footerStart = reference.indexOf('<tr><td bgcolor="#171715" style="background-color:#171715;padding-top:32px');
const header = reference.slice(0, contentStart);
const footer = reference.slice(footerStart).replace(/<a href="__UNSUBSCRIBE__"[^>]*>Cancel request \/ unsubscribe<\/a> &nbsp;·&nbsp; /, '');

export function brandEmail({ title, preheader, content }) {
  return header
    .replace('<title>Confirm your INFIRALS launch updates</title>', `<title>${title}</title>`)
    .replace('One last step: confirm your email for INFIRALS launch updates. This link expires in 24 hours.', preheader)
    + content + '</td></tr>\n' + footer;
}

export const emailFonts = {
  body: 'Arial,Helvetica,sans-serif',
  display: "'IBM Plex Sans Condensed','Arial Narrow',Arial,Helvetica,sans-serif",
  mono: "'IBM Plex Mono','Courier New',monospace",
};
