// Explicit owner-authorized real backend enable for localhost final testing.
// No migration, deployment, cleanup, member mutation or secret stdout.
import fs from 'node:fs/promises';
import pg from 'pg';
const mode = process.argv[2];
if (!['--check', '--enable', '--configure-local'].includes(mode)) throw Error('MODE');
const target = 'uvyolagblkpfmagfxskg';
const source = await fs.readFile('.env.local', 'utf8');
const env = Object.fromEntries([...source.matchAll(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/gm)].map(([, key, raw]) => [key, /^(["']).*\1$/.test(raw.trim()) ? raw.trim().slice(1, -1) : raw.trim()]));
const origin = 'http://localhost:3001';
const folder = 'output/qa/profile-real-local-20261015';
await fs.mkdir(folder, { recursive: true });
let db, committed = false;
try {
  if (env.NEXT_PUBLIC_SUPABASE_URL !== `https://${target}.supabase.co` || !env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || !env.SUPABASE_SECRET_KEY || !env.OPENAI_API_KEY || !env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || env.NEXT_PUBLIC_TURNSTILE_SITE_KEY === '1x00000000000000000000AA') throw Error('REAL_CONFIG_MISSING');
  const url = new URL(env.PROFILE_RELEASE_DATABASE_URL);
  if (!(url.hostname.endsWith('.pooler.supabase.com') && url.username === `postgres.${target}` || url.hostname === `db.${target}.supabase.co`)) throw Error('TARGET');
  for (const key of ['sslmode', 'sslcert', 'sslkey', 'sslrootcert']) url.searchParams.delete(key);
  const ca = await fs.readFile(env.MEMBER_PROFILE_DATABASE_CA_FILE, 'utf8');
  db = new pg.Client({ connectionString: url.toString(), ssl: { ca, rejectUnauthorized: true }, connectionTimeoutMillis: 10000, statement_timeout: 15000 });
  await db.connect();
  await db.query(mode === '--enable' ? 'begin' : 'begin isolation level repeatable read read only');
  const settings = (await db.query('select * from member_profile.release_settings where singleton' + (mode === '--enable' ? ' for update' : ''))).rows[0];
  if (!settings || settings.maintenance_enabled) throw Error('MAINTENANCE_NOT_HELD');
  for (const field of ['public_requests_hour', 'egress_bytes_month', 'processing_global_hour', 'private_data_bytes', 'receipt_bytes', 'cleanup_batch']) if (!(Number(settings[field]) > 0)) throw Error('BUDGET_UNCONFIGURED');
  const buckets = (await db.query("select id,public from storage.buckets where id='profile-media'")).rows;
  if (buckets.length !== 1 || buckets[0].public) throw Error('PRIVATE_BUCKET_REQUIRED');
  const inventory = (await db.query('select (select count(*)::int from public.account_profiles) accounts,(select count(*)::int from member_profile.content) profiles,(select count(*)::int from member_profile.assets) assets')).rows[0];
  if (mode === '--enable') {
    // Save the exact reversible configuration before touching its single flag.
    if (settings.enabled) throw Error('ALREADY_ENABLED');
    await fs.writeFile(folder + '/before-enable.json', JSON.stringify({ target, settings, inventory, authorization: 'Owner explicitly approved real hosted profile backend enable for localhost final testing; no website deployment/cleanup' }, null, 2), { flag: 'wx' });
    await db.query('update member_profile.release_settings set enabled=true where singleton and enabled=false and maintenance_enabled=false');
    const after = (await db.query('select * from member_profile.release_settings where singleton')).rows[0];
    for (const key of Object.keys(settings)) if (key !== 'enabled' && after[key] !== settings[key]) throw Error('UNRELATED_SETTING_CHANGED');
    await db.query('commit'); committed = true;
    await fs.writeFile('docs/accounts/profile/evidence/real-local-backend-enable-20261015.json', JSON.stringify({ date: new Date().toISOString(), target, status: 'PASS', before: settings, after, inventory, websiteDeployment: false, cleanupActivated: false, memberDataDeleted: false, scope: 'Explicitly authorized backend release flag; direct public backend projection now allowed. Website runs locally only.' }, null, 2));
    console.log('PASS real hosted profile backend enabled; maintenance OFF; no deployment or member-data mutation.');
  } else {
    await db.query('rollback');
    if (mode === '--configure-local') {
      if (!settings.enabled) throw Error('BACKEND_STILL_HELD');
      const additions = { MEMBER_PROFILE_ENABLED: 'true', MEMBER_PROFILE_AUTH_URL: env.NEXT_PUBLIC_SUPABASE_URL, MEMBER_PROFILE_AUTH_KEY: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, MEMBER_PROFILE_STORAGE_KEY: env.SUPABASE_SECRET_KEY, MEMBER_PROFILE_ORIGIN: origin, MEMBER_PROFILE_MEDIA_ENABLED: 'true', MEMBER_PROFILE_MODERATION_POLICY: 'reject-flagged-v1', MEMBER_PROFILE_ISOLATED_TEST: 'no', MEMBER_PROFILE_TEST_MODERATION: '', MEMBER_PROFILE_TEST_DIST: '' };
      let updated = source;
      for (const [key, value] of Object.entries(additions)) {
        const pattern = new RegExp('^\\s*' + key + '\\s*=.*$', 'gm');
        if (pattern.test(updated)) updated = updated.replace(pattern, `${key}=${value}`);
        else updated += `\n${key}=${value}`;
      }
      if (await fs.readFile('.env.local', 'utf8') !== source) throw Error('ENV_CHANGED');
      await fs.writeFile(folder + '/prior-local-env.private', source, { flag: 'wx' });
      await fs.writeFile('.env.local', updated);
      console.log('PASS localhost configuration uses real Auth/CAPTCHA/backend/moderation; test settings disabled.');
    } else {
      await fs.writeFile(folder + '/preflight.json', JSON.stringify({ status: 'PASS', target, settings, inventory, buckets, realCaptchaConfigured: true, realAuthConfigured: true }, null, 2));
      console.log(JSON.stringify({ status: 'PASS_PREFLIGHT', settings, inventory, privateBucket: true }));
    }
  }
} catch (error) {
  if (db && !committed) await db.query('rollback').catch(() => {});
  console.error(JSON.stringify({ status: 'FAIL', committed, code: /^[A-Z_]+$/.test(error.message) ? error.message : 'DIAGNOSTIC_WITHHELD' })); process.exitCode = 1;
} finally { await db?.end().catch(() => {}); }
