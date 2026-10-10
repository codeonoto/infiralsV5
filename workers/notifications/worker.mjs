const cookieName = 'infirals_notify';
const consentVersion = 'launch-updates-2026-10-10';
const day = 86400;

export function maskEmail(email) {
  const [local, domain] = email.split('@');
  // Short addresses must still hide at least one character; never expose the whole local part.
  if (local.length <= 6) return `${local.slice(0, Math.min(2, Math.max(0, local.length - 1)))}***@${domain}`;
  return `${local.slice(0, 3)}${'*'.repeat(Math.min(8, local.length - 6))}${local.slice(-3)}@${domain}`;
}

export async function hash(value) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))].map(x => x.toString(16).padStart(2, '0')).join('');
}

function token() {
  return [...crypto.getRandomValues(new Uint8Array(32))].map(x => x.toString(16).padStart(2, '0')).join('');
}

async function readSmallBody(request) {
  if (!request.body) return '';
  const reader = request.body.getReader();
  const parts = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 4096) { await reader.cancel(); return null; }
    parts.push(value);
  }
  const joined = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) { joined.set(part, offset); offset += part.byteLength; }
  return new TextDecoder().decode(joined);
}

function json(body, status = 200, cookie) {
  const headers = new Headers({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store, private', 'X-Content-Type-Options': 'nosniff' });
  if (cookie) headers.set('Set-Cookie', cookie);
  return new Response(JSON.stringify(body), { status, headers });
}

function sessionCookie(value, remember) {
  return `${cookieName}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${remember ? 90 * day : 0}`;
}

async function session(request, env, now) {
  const raw = request.headers.get('cookie')?.split(';').map(x => x.trim()).find(x => x.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
  if (!raw || !/^[a-f0-9]{64}$/.test(raw)) return null;
  return env.DB.prepare('SELECT s.id,s.email,s.status,b.verified FROM browser_sessions b JOIN subscribers s ON s.id=b.subscriber_id WHERE b.hash=? AND b.expires>?').bind(await hash(raw), now).first();
}

async function makeSession(env, id, verified, remember, now) {
  if (!remember) return sessionCookie('', false);
  const raw = token();
  await env.DB.prepare('INSERT INTO browser_sessions(hash,subscriber_id,verified,expires) VALUES(?,?,?,?)').bind(await hash(raw), id, verified ? 1 : 0, now + 90 * day).run();
  return sessionCookie(raw, true);
}

function summary(row) {
  return { maskedEmail: maskEmail(row.email), status: row.status === 'unsubscribed' ? 'unsubscribed' : row.verified ? row.status : 'pending' };
}

function confirmationEmail(confirmUrl, unsubscribeUrl) {
  const html = `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Confirm your INFIRALS launch updates</title></head><body style="margin:0;background:#efeee8"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:32px 16px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;font-family:Arial,Helvetica,sans-serif"><tr><td style="padding:28px 32px;background:#b8edcf;font-size:24px;font-weight:bold;color:#111">INFIRALS</td></tr><tr><td style="padding:40px 32px;background:#111;color:#efeee8"><p style="font-size:12px;letter-spacing:2px;color:#b8edcf">PLAY · CREATE · BELONG</p><h1 style="font-size:42px;line-height:1.05;margin:28px 0">YOUR NEXT<br>CHAPTER IS COMING</h1><p style="font-size:17px;line-height:1.6">One last step: confirm your email for INFIRALS launch announcements, including Store, xStudio and xSkills.</p><table role="presentation" cellspacing="0" cellpadding="0"><tr><td style="padding:16px 22px;background:#b8edcf;border-radius:999px"><a href="${confirmUrl}" style="color:#111;font-size:16px;font-weight:bold;text-decoration:none">Confirm launch updates →</a></td></tr></table><p style="font-size:14px;line-height:1.6;margin-top:28px;color:#c9c8c2">This link expires in 24 hours. No launch date has been announced yet. If you did not request this, ignore this email; you will not be added to the confirmed list.</p></td></tr><tr><td style="padding:24px 32px;background:#fff;color:#333;font-size:13px;line-height:1.7">INFIRALS community · <a href="https://infirals.in" style="color:#111">infirals.in</a><br>Questions? <a href="mailto:official@infirals.in" style="color:#111">official@infirals.in</a><br><a href="${unsubscribeUrl}" style="color:#555">Cancel this request / unsubscribe</a></td></tr></table></td></tr></table></body></html>`;
  return { html, text: `Confirm your INFIRALS launch updates, including Store, xStudio and xSkills: ${confirmUrl}\nThis link expires in 24 hours. If you did not request this, ignore this email.\nCancel / unsubscribe: ${unsubscribeUrl}\nContact: official@infirals.in` };
}

async function sendConfirmation(env, email, id, confirmation, unsubscribe, digest) {
  const confirmUrl = `${env.SITE_URL}/notifications/confirm?token=${confirmation}`;
  const unsubscribeUrl = `${env.SITE_URL}/notifications/unsubscribe?token=${unsubscribe}`;
  const body = JSON.stringify({ from: 'INFIRALS <official@infirals.in>', reply_to: 'official@infirals.in', to: [email], subject: 'Confirm your INFIRALS launch updates', ...confirmationEmail(confirmUrl, unsubscribeUrl), headers: { 'List-Unsubscribe': `<${env.SITE_URL}/api/notifications/unsubscribe?token=${unsubscribe}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } });
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': `infirals-confirm-${id}-${digest}` }, body, signal: AbortSignal.timeout(12000) });
      if (response.ok) return true;
      if (response.status < 500) return false;
    } catch { /* Retry the exact payload once with the same idempotency key. */ }
  }
  return false;
}

const worker = {
  async fetch(request, env) {
    const now = Math.floor(Date.now() / 1000);
    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/api\/notifications/, '');
    try {
      if (request.method === 'GET' && path === '/config') return json({ enabled: Boolean(env.RESEND_API_KEY && env.TURNSTILE_SECRET), siteKey: env.TURNSTILE_SITE_KEY });
      if (request.method === 'GET' && path === '/status') {
        const found = await session(request, env, now);
        return json(found ? summary(found) : { status: 'none' });
      }
      // One-click unsubscribe is authenticated by its unguessable token, not a browser origin.
      const oneClick = path === '/unsubscribe' && request.method === 'POST' && url.searchParams.has('token');
      if (!oneClick && request.headers.get('origin') !== env.SITE_URL) return json({ error: 'Please use the form on infirals.in' }, 403);
      if (request.method === 'DELETE' && path === '/session') {
        const raw = request.headers.get('cookie')?.split(';').map(x => x.trim()).find(x => x.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
        if (raw && /^[a-f0-9]{64}$/.test(raw)) await env.DB.prepare('DELETE FROM browser_sessions WHERE hash=?').bind(await hash(raw)).run();
        return json({ status: 'none' }, 200, sessionCookie('', false));
      }
      if (request.method !== 'POST') return json({ error: 'Not found' }, 404);
      if (Number(request.headers.get('content-length') || 0) > 4096) return json({ error: 'Request too large' }, 413);
      const rawBody = await readSmallBody(request);
      if (rawBody === null) return json({ error: 'Request too large' }, 413);
      let data;
      try { data = oneClick ? {} : JSON.parse(rawBody); } catch { return json({ error: 'Please check the form and try again' }, 400); }
      if (!data || typeof data !== 'object' || Array.isArray(data)) return json({ error: 'Please check the form and try again' }, 400);
      if (path === '/confirm' || path === '/unsubscribe') {
        const supplied = oneClick ? url.searchParams.get('token') : data.token;
        if (typeof supplied !== 'string' || !/^[a-f0-9]{64}$/.test(supplied)) return json({ error: 'This link is invalid or expired' }, 400);
        const digest = await hash(supplied);
        if (path === '/unsubscribe') {
          const found = await env.DB.prepare('SELECT id FROM subscribers WHERE unsubscribe_hash=? OR id=(SELECT subscriber_id FROM unsubscribe_tokens WHERE hash=?)').bind(digest, digest).first();
          if (!found) return json({ error: 'This link is invalid or expired' }, 400);
          await env.DB.batch([env.DB.prepare("UPDATE subscribers SET status='unsubscribed',confirm_hash=NULL,confirm_expires=NULL WHERE id=?").bind(found.id), env.DB.prepare('DELETE FROM browser_sessions WHERE subscriber_id=?').bind(found.id)]);
          return json({ status: 'unsubscribed' }, 200, sessionCookie('', false));
        }
        const found = await env.DB.prepare("UPDATE subscribers SET status='confirmed',confirm_hash=NULL,confirm_expires=NULL WHERE confirm_hash=? AND confirm_expires>? RETURNING id,email,status").bind(digest, now).first();
        if (!found) return json({ error: 'This link has expired or already been used. Request a fresh one from Notify Me.' }, 400);
        return json(summary({ ...found, verified: 1 }), 200, await makeSession(env, found.id, true, data.remember === true, now));
      }
      if (path !== '/subscribe') return json({ error: 'Not found' }, 404);
      if (!env.RESEND_API_KEY || !env.TURNSTILE_SECRET) return json({ error: 'Notifications are temporarily unavailable. Please try again later.' }, 503);
      const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
      if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) || email.length > 254 || email.split('@')[0].length > 64 || data.consent !== true) return json({ error: 'Enter a valid email and agree to receive launch updates' }, 400);
      if (data.website) return json({ error: 'Please use the notification form' }, 400);
      const owned = await session(request, env, now);
      if (owned?.email === email && owned.verified && owned.status === 'confirmed') return json(summary(owned));
      if (typeof data.turnstileToken !== 'string' || data.turnstileToken.length > 2048 || !data.turnstileToken) return json({ error: 'Complete the security check and try again' }, 403);
      const verification = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: data.turnstileToken }), signal: AbortSignal.timeout(10000) });
      if (!verification.ok) return json({ error: 'Security check unavailable. Please try again.' }, 503);
      const check = await verification.json();
      if (!check.success || check.action !== 'notify' || check.hostname !== new URL(env.SITE_URL).hostname) return json({ error: 'Security check expired. Please try again.' }, 403);
      await env.DB.batch([env.DB.prepare('DELETE FROM browser_sessions WHERE expires<?').bind(now), env.DB.prepare("DELETE FROM subscribers WHERE status='pending' AND confirm_expires<?").bind(now - 7 * day), env.DB.prepare('DELETE FROM send_budget WHERE day<?').bind(new Date((now - 7 * day) * 1000).toISOString().slice(0, 10))]);
      const id = crypto.randomUUID();
      await env.DB.prepare('INSERT OR IGNORE INTO subscribers(id,email,consent_at,consent_version) VALUES(?,?,?,?)').bind(id, email, now, consentVersion).run();
      const confirmation = token(), unsubscribe = token(), digest = await hash(confirmation);
      const claimed = await env.DB.prepare("UPDATE subscribers SET status=CASE WHEN status='unsubscribed' THEN 'pending' ELSE status END,attempts=CASE WHEN attempt_window<? THEN 1 ELSE attempts+1 END,attempt_window=CASE WHEN attempt_window<? THEN ? ELSE attempt_window END,last_send=?,confirm_hash=?,confirm_expires=?,unsubscribe_hash=COALESCE(unsubscribe_hash,?),consent_at=?,consent_version=? WHERE email=? AND last_send<=? AND (attempt_window<? OR attempts<3) RETURNING id,email,status").bind(now - 3600, now - 3600, now, now, digest, now + day, await hash(unsubscribe), now, consentVersion, email, now - 60, now - 3600).first();
      if (!claimed) return json({ error: 'Please wait a minute before requesting another email. Maximum three requests per hour.' }, 429);
      await env.DB.prepare('INSERT INTO unsubscribe_tokens(hash,subscriber_id) VALUES(?,?)').bind(await hash(unsubscribe), claimed.id).run();
      const budget = await env.DB.prepare('INSERT INTO send_budget(day,count) VALUES(?,1) ON CONFLICT(day) DO UPDATE SET count=count+1 WHERE count<80 RETURNING count').bind(new Date(now * 1000).toISOString().slice(0, 10)).first();
      if (!budget) return json({ error: 'Today’s notification limit has been reached. Please try again tomorrow.' }, 429);
      if (!await sendConfirmation(env, claimed.email, claimed.id, confirmation, unsubscribe, digest)) return json({ error: 'We could not send your confirmation email. Please wait a minute and try again.' }, 503);
      return json({ maskedEmail: maskEmail(email), status: 'pending' }, 200, await makeSession(env, claimed.id, false, data.remember === true, now));
    } catch {
      // Never log email addresses, confirmation tokens, request bodies or provider credentials.
      console.error(JSON.stringify({ event: 'notifications_request_failed', path }));
      return json({ error: 'Notifications are temporarily unavailable. Please try again later.' }, 503);
    }
  },
};

export default worker;
