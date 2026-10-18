import fs from 'node:fs/promises';
import pg from 'pg';
const mode=process.argv[2];
const soundcloud=process.argv[3]==='--soundcloud';
const audius=process.argv[3]==='--audius';
const jiosaavn=process.argv[3]==='--jiosaavn';
if(!['--check','--apply'].includes(mode))throw Error('MODE_REQUIRED');
const source=await fs.readFile('.env.local','utf8');
const env=Object.fromEntries([...source.matchAll(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/gm)].map(([,key,value])=>[key,value.trim().replace(/^(['"])(.*)\1$/,'$2')]));
const target='uvyolagblkpfmagfxskg',url=new URL(env.PROFILE_RELEASE_DATABASE_URL);
if(env.NEXT_PUBLIC_SUPABASE_URL!==`https://${target}.supabase.co`||!((url.hostname.endsWith('.pooler.supabase.com')&&url.username===`postgres.${target}`)||url.hostname===`db.${target}.supabase.co`))throw Error('TARGET_MISMATCH');
for(const key of ['sslmode','sslcert','sslkey','sslrootcert'])url.searchParams.delete(key);
const db=new pg.Client({connectionString:url.toString(),ssl:{ca:await fs.readFile(env.MEMBER_PROFILE_DATABASE_CA_FILE,'utf8'),rejectUnauthorized:true},connectionTimeoutMillis:10000,statement_timeout:15000});
try {
  await db.connect();await db.query('begin');await db.query("set local lock_timeout='5s'");
  const fingerprint=async()=>JSON.stringify((await db.query(`select
    (select md5(coalesce(string_agg(to_jsonb(c)::text,'' order by owner_id),'')) from member_profile.content c) content,
    (select md5(coalesce(string_agg(to_jsonb(s)::text,'' order by owner_id),'')) from member_profile.state s) state,
    (select to_jsonb(r) from member_profile.release_settings r where singleton) release,
    (select string_agg(p.proname||coalesce(p.proacl::text,''),',' order by p.proname) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='member_profile' and p.proname like 'normalize_profile%') permissions`)).rows[0]);
  const before=await fingerprint();
  await db.query(await fs.readFile(jiosaavn?'supabase/migrations/20261015183624_member_profile_jiosaavn_music.sql':audius?'supabase/migrations/20261015182426_member_profile_audius_music.sql':soundcloud?'supabase/migrations/20261015175002_member_profile_soundcloud_music.sql':'scripts/sql/profile-youtube-music.sql','utf8'));
  const row=(await db.query('select owner_id,data from member_profile.content limit 1')).rows[0];
  if(!row)throw Error('NO_PROFILE_FOR_VALIDATION');
  const valid=[{kind:'youtube_video',id:'dQw4w9WgXcQ'},{kind:'youtube_playlist',id:'PL1234567890abcdefgh'},{kind:'track',id:'4uLU6hMCjMI75M1A2tKUQC'},null,...(soundcloud||audius||jiosaavn?[{kind:'soundcloud_track',id:'artist/song'},{kind:'soundcloud_playlist',id:'artist/sets/playlist'}]:[]),...(audius?[{kind:'audius_track',id:'blQ8b'},{kind:'audius_playlist',id:'DyXwx'}]:[]),...(jiosaavn?[{kind:'jiosaavn_track',id:'rjkrTnma'},{kind:'jiosaavn_playlist',id:'802336660'}]:[])];
  for(const music of valid) {
    const input={...row.data,spotify:music};
    const normalized=(await db.query('select member_profile.normalize_profile($1::jsonb,$2::uuid,false) value',[JSON.stringify(input),row.owner_id])).rows[0].value;
    if(music ? normalized.spotify?.kind!==music.kind || normalized.spotify?.id!==music.id : normalized.spotify!==null)throw Error('MUSIC_ROUNDTRIP_FAILED');
  }
  const invalid=[{kind:'youtube_video',id:'bad'},{kind:'youtube_playlist',id:'RD1234567890'},{kind:'iframe',id:'dQw4w9WgXcQ'},...(soundcloud||audius||jiosaavn?[{kind:'soundcloud_track',id:'../secret'},{kind:'soundcloud_playlist',id:'artist/not-sets/list'}]:[]),...(audius?[{kind:'audius_track',id:'../secret'},{kind:'audius_playlist',id:'<iframe>'}]:[]),...(jiosaavn?[{kind:'jiosaavn_track',id:'../secret'},{kind:'jiosaavn_playlist',id:'<iframe>'}]:[])];
  for(const music of invalid) {
    await db.query('savepoint invalid_music');let rejected=false;
    try {await db.query('select member_profile.normalize_profile($1::jsonb,$2::uuid,false)',[JSON.stringify({...row.data,spotify:music}),row.owner_id]);}
    catch(error){if(error.code!=='22023')throw error;rejected=true;}
    await db.query('rollback to savepoint invalid_music');
    if(!rejected)throw Error('INVALID_MUSIC_ACCEPTED');
  }
  if(await fingerprint()!==before)throw Error('MEMBER_DATA_OR_PERMISSIONS_CHANGED');
  await db.query(mode==='--apply'?'commit':'rollback');
  console.log(JSON.stringify({status:mode==='--apply'?'APPLIED':'DRY_RUN_PASS',validSelections:valid.length,invalidSelectionsRejected:invalid.length,memberDataAndPermissionsPreserved:true}));
} catch(error) {
  await db.query('rollback').catch(()=>{});
  console.error(JSON.stringify({status:'FAIL',code:error.code??'FAILED',message:/^[A-Z_]+$/.test(error.message)?error.message:'Diagnostic withheld'}));process.exitCode=1;
} finally {await db.end().catch(()=>{});}
