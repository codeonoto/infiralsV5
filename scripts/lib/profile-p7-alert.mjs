// Operations only: fixed owner recipient, aggregate states, no member data.
import {createHash} from 'node:crypto';
import {brandEmail} from '../../workers/email/brand-email.mjs';

const states = new Set(['ALERT_CAP_REACHED', 'BLOCKED_UNCONFIGURED']);
export function alertPlan(snapshot, previous = {}, now = Date.now(), test = false) {
  const observed = Date.parse(snapshot?.observed_at);
  let category;
  if (test) category = 'TEST';
  else if (!Number.isFinite(observed) || observed > now + 60000 || now - observed > 3 * 3600000) category = 'MONITOR_STALE';
  else if (states.has(snapshot?.report?.status)) category = snapshot.report.status;
  else if (snapshot?.report?.status === 'PASS') return {send: false, reason: 'HEALTHY'};
  else category = 'MONITOR_INVALID';
  // Never copy arbitrary DB JSON, object keys, member IDs or raw diagnostics into email.
  const signature = createHash('sha256').update(category).digest('hex');
  const last = Date.parse(previous.acceptedAt);
  if (!test && previous.signature === signature && Number.isFinite(last) && last <= now && now - last < 24 * 3600000) return {send: false, reason: 'ALREADY_NOTIFIED'};
  const date = new Date(now).toISOString();
  return {send: true, category, signature, at: date,
    idempotencyKey: 'infirals-p7-' + signature + '-' + date.slice(0, 10),
    subject: 'INFIRALS profile operations: ' + category,
    text: 'Profile operations state: ' + category + '. Check the private P7 operations report. This message does not enable profiles or delete media.'};
}

export async function deliverAlert(plan, apiKey, fetcher = fetch) {
  if (!plan.send) return {status: 'SKIPPED', reason: plan.reason};
  if (typeof apiKey !== 'string' || !/^re_[A-Za-z0-9_-]+$/.test(apiKey)) return {status: 'BLOCKED', reason: 'EMAIL_CREDENTIAL_MISSING'};
  const body = {from: 'INFIRALS <auth@infirals.in>', to: ['infirals@gmail.com'],
    subject: plan.subject, text: plan.text,
    html: brandEmail({title: plan.subject, preheader: plan.text,
      content: '<p style="margin-top:38px;font-family:Arial,Helvetica,sans-serif;color:#171715">' + plan.text + '</p>'})};
  try {
    const response = await fetcher('https://api.resend.com/emails', {method: 'POST',
      headers: {Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json', 'Idempotency-Key': plan.idempotencyKey},
      body: JSON.stringify(body), signal: AbortSignal.timeout(12000)});
    // API acceptance is not inbox receipt. Discard provider bodies/IDs and error text.
    if (!response.ok) return {status: 'FAIL', reason: response.status === 429 ? 'PROVIDER_RATE_LIMIT' : 'PROVIDER_REJECTED'};
    return {status: 'ACCEPTED_RECEIPT_PENDING', signature: plan.signature, acceptedAt: plan.at};
  } catch {return {status: 'FAIL', reason: 'PROVIDER_UNAVAILABLE'};}
}
