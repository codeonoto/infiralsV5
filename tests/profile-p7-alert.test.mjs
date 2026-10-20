import assert from 'node:assert/strict';
import test from 'node:test';
import {alertPlan, deliverAlert} from '../scripts/lib/profile-p7-alert.mjs';
const now = Date.parse('2026-10-14T16:00:00Z');
const snapshot = status => ({observed_at: new Date(now).toISOString(), report: {status, secret: 'DO_NOT_COPY', email: 'member@example.invalid'}});
test('Healthy monitoring sends nothing; stale, future and invalid reports fail visibly', () => {
  assert.equal(alertPlan(snapshot('PASS'), {}, now).send, false);
  for (const value of [null, {...snapshot('PASS'), observed_at: '2026-10-14T10:00:00Z'}, {...snapshot('PASS'), observed_at: '2026-10-15T10:00:00Z'}]) assert.equal(alertPlan(value, {}, now).category, 'MONITOR_STALE');
  assert.equal(alertPlan(snapshot('SURPRISE'), {}, now).category, 'MONITOR_INVALID');
});
test('Repeated categories deduplicate for 24h; failures are not marked delivered', async () => {
  const plan = alertPlan(snapshot('ALERT_CAP_REACHED'), {}, now);
  const success = await deliverAlert(plan, 're_test', async () => ({ok: true}));
  assert.equal(alertPlan(snapshot('ALERT_CAP_REACHED'), success, now + 1000).send, false);
  assert.equal(alertPlan(snapshot('ALERT_CAP_REACHED'), success, now + 86400001).send, true);
  assert.equal(alertPlan(snapshot('BLOCKED_UNCONFIGURED'), success, now + 1000).send, true);
  const failed = await deliverAlert(plan, 're_test', async () => ({ok: false, status: 429}));
  assert.equal(failed.status, 'FAIL'); assert.equal(failed.acceptedAt, undefined);
});
test('Fixed owner delivery uses branded email, idempotency and excludes arbitrary snapshot fields', async () => {
  const plan = alertPlan(snapshot('BLOCKED_UNCONFIGURED'), {}, now);
  await deliverAlert(plan, 're_test', async (url, request) => {
    assert.equal(url, 'https://api.resend.com/emails');
    const body = JSON.parse(request.body); assert.deepEqual(body.to, ['infirals@gmail.com']);
    assert.ok(body.html.includes('INFIRALS')); assert.ok(request.headers['Idempotency-Key']);
    assert.ok(!request.body.includes('DO_NOT_COPY')); assert.ok(!request.body.includes('member@example.invalid'));
    return {ok: true};
  });
});
test('Missing credentials and raw provider failures cannot leak or silently pass', async () => {
  const plan = alertPlan(snapshot('ALERT_CAP_REACHED'), {}, now);
  assert.equal((await deliverAlert(plan, null, () => {throw Error('must not call');})).status, 'BLOCKED');
  const result = await deliverAlert(plan, 're_test', () => {throw Error('secret URL token');});
  assert.equal(result.status, 'FAIL'); assert.ok(!JSON.stringify(result).includes('secret'));
  assert.equal(alertPlan(snapshot('PASS'), {}, now, true).category, 'TEST');
});
