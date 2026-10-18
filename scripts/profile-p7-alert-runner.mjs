// Local operator runner; never website deployment, DB writes or media deletion.
import fs from 'node:fs/promises';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {alertPlan, deliverAlert} from './lib/profile-p7-alert.mjs';
const root = path.resolve(import.meta.dirname, '..');
const folder = path.join(root, 'output/qa/p7-release');
const mode = process.argv[2];
const scheduled = process.argv[3] === '--scheduled';
if (!(process.argv.length === 3 || process.argv.length === 4 && scheduled && mode === '--run-once') || !['--check', '--send-test', '--run-once'].includes(mode)) throw Error('Use --check, --send-test or --run-once; --scheduled is only valid with --run-once. No cleanup mode.');
let locked = false;
const lock = path.join(folder, 'alert-runner.lock');
const proof = scheduled ? path.join(folder, 'alert-latest.json') : path.join(root, 'docs/accounts/profile/evidence/p7-alert-runner-20261014.json');
async function finish(result) {
  await fs.writeFile(proof, JSON.stringify({date: new Date().toISOString(), mode, ...result, recipient: 'infirals@gmail.com', invokedByScheduler: scheduled, cleanup: false, websiteDeployment: false}, null, 2) + '\n');
  if (['FAIL', 'BLOCKED'].includes(result.status)) process.exitCode = 1;
  console.log(JSON.stringify(result));
}
try {
  await fs.mkdir(folder, {recursive: true});
  try {await fs.mkdir(lock); locked = true;} catch (error) {if (error.code === 'EEXIST') {await finish({status: 'SKIPPED_BUSY'});} else throw error;}
  if (locked) {
    let source = '';
    try {source = await fs.readFile(path.join(folder, 'operations-alert.env'), 'utf8');} catch (error) {if (error.code !== 'ENOENT') throw error;}
    const matches = [...source.matchAll(/^\s*P7_RESEND_API_KEY\s*=\s*(.*)$/gm)];
    let key = matches.length === 1 ? matches[0][1].trim() : null;
    if (key && ['"', "'"].includes(key[0]) && key.at(-1) === key[0]) key = key.slice(1, -1);
    if (!key || !/^re_[A-Za-z0-9_-]+$/.test(key)) await finish({status: 'BLOCKED', reason: 'EMAIL_CREDENTIAL_MISSING', liveEmailSent: false});
    else if (mode === '--check') await finish({status: 'PASS_CONFIG_ONLY', receipt: 'NOT_TESTED', liveEmailSent: false});
    else {
      let snapshot = null;
      if (mode === '--run-once') {
        const code = await new Promise(resolve => {
          const child = spawn(process.execPath, [path.join(root, 'scripts/profile-p7-readonly-operations.mjs'), ...(scheduled ? ['--scheduled'] : [])], {cwd: root, windowsHide: true, stdio: 'ignore'});
          child.on('error', () => resolve(-1)); child.on('exit', resolve);
        });
        if (code === 0) snapshot = JSON.parse(await fs.readFile(scheduled ? path.join(folder, 'monitor-latest.json') : path.join(root, 'docs/accounts/profile/evidence/p7-followup-hosted-readonly-20261014.json'), 'utf8')).snapshot;
      }
      const statePath = path.join(folder, 'alert-delivery-state.json');
      let previous = {};
      try {const bytes = await fs.readFile(statePath); if (bytes.length > 8192) throw Error('STATE_LIMIT'); previous = JSON.parse(bytes.toString());} catch (error) {if (error.code !== 'ENOENT') throw error;}
      const now = Date.now(), day = new Date(now).toISOString().slice(0, 10);
      const count = previous.day === day ? previous.acceptedCount ?? 0 : 0;
      // Local send safeguard only: do not consume unbounded/shared auth email allowance.
      if (!Number.isInteger(count) || count < 0) throw Error('STATE_INVALID');
      if (count >= 3 || mode === '--send-test' && previous.testDay === day) await finish({status: 'BLOCKED', reason: 'LOCAL_EMAIL_SAFEGUARD', liveEmailSent: false});
      else {
        const plan = alertPlan(snapshot, previous, now, mode === '--send-test');
        const result = await deliverAlert(plan, key);
        if (result.status === 'ACCEPTED_RECEIPT_PENDING') {
          const next = {...result, day, acceptedCount: count + 1, testDay: mode === '--send-test' ? day : previous.testDay};
          const temporary = statePath + '.tmp';
          await fs.writeFile(temporary, JSON.stringify(next) + '\n'); await fs.rename(temporary, statePath);
        }
        await finish({...result, inboxReceipt: 'NOT_VERIFIED', liveEmailSent: result.status === 'ACCEPTED_RECEIPT_PENDING'});
      }
    }
  }
} catch {console.error('Operations alert runner failed; raw diagnostics withheld.'); process.exitCode = 1;}
finally {if (locked) await fs.rmdir(lock).catch(() => {});}
