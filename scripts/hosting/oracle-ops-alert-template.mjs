import { brandEmail } from '../../workers/email/brand-email.mjs';

// Placeholders are filled with escaped operational summaries by the monitor.
process.stdout.write(brandEmail({
  title: '__INFIRALS_OPS_TITLE__',
  preheader: 'A status update from your INFIRALS VPS monitor.',
  content: `<h1 style="margin:32px 0 16px;font:700 28px/1.2 Arial,Helvetica,sans-serif;color:#171715">__INFIRALS_OPS_TITLE__</h1>
<p style="margin:0 0 16px;font:14px/1.6 Arial,Helvetica,sans-serif;color:#444">Checked: __INFIRALS_OPS_TIME__</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse">__INFIRALS_OPS_CONTENT__</table>
<p style="margin:24px 0 0;font:13px/1.6 Arial,Helvetica,sans-serif;color:#444">Review the VPS status before taking action. This monitor reports problems; it does not restart services or delete data.</p>`,
}));
