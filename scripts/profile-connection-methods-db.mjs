import fs from 'node:fs/promises';
import pg from 'pg';
const source=await fs.readFile('.env.local','utf8');
const env=Object.fromEntries([...source.matchAll(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/gm)].map(([,key,value])=>[key,value.trim().replace(/^(['"])(.*)\1$/,'$2')]));
const target='uvyolagblkpfmagfxskg',url=new URL(env.PROFILE_RELEASE_DATABASE_URL);
if(env.NEXT_PUBLIC_SUPABASE_URL!==`https://${target}.supabase.co`||!((url.hostname.endsWith('.pooler.supabase.com')&&url.username===`postgres.${target}`)||url.hostname===`db.${target}.supabase.co`))throw Error('TARGET_MISMATCH');
for(const key of ['sslmode','sslcert','sslkey','sslrootcert'])url.searchParams.delete(key);
const db=new pg.Client({connectionString:url.toString(),ssl:{ca:await fs.readFile(env.MEMBER_PROFILE_DATABASE_CA_FILE,'utf8'),rejectUnauthorized:true},connectionTimeoutMillis:10000,statement_timeout:15000});
try{
 await db.connect();await db.query('begin');await db.query("set local lock_timeout='5s'");

 const statements=[];
 for(const signature of ['member_profile.valid_link(text,text)','member_profile.normalize_links(jsonb,boolean)','member_profile.record_proof(text,text,text,text,uuid)','member_profile.disconnect(text,uuid)']) {
  let definition=(await db.query('select pg_get_functiondef($1::regprocedure) definition',[signature])).rows[0].definition;
  if(!definition.includes("'spotify'")) {
   if(signature.includes('valid_link')) definition=definition.replace("    when 'steam'", () => "    when 'spotify' then if host<>'open.spotify.com' then return false; end if; rx := '^/user/[A-Za-z0-9._-]{1,128}/?$';\n    when 'steam'");
   else definition=definition.replaceAll("'twitch','kick']","'twitch','kick','spotify']").replaceAll("'xbox','playstation']","'xbox','playstation','spotify']").replace('then 5 else 9 end','then 5 else 10 end');
   if(signature.includes('normalize_links'))definition=definition.replace("'riot','steam','epic','xbox','playstation','spotify'", "'riot','steam','epic','xbox','playstation'");
   if(!definition.includes("'spotify'"))throw Error('PATCH_FAILED');
   statements.push(definition.trimEnd()+';');
  }
 }
 for(const table of ['proofs','connection_flows']){
  const constraint=(await db.query("select conname,pg_get_constraintdef(oid) definition from pg_constraint where conrelid=$1::regclass and contype='c' and conname like '%provider_check'",['member_profile.'+table])).rows[0];
  if(!constraint)throw Error('MISSING_CONSTRAINT');
  if(!constraint.definition.includes("'spotify'")){
   statements.push('alter table member_profile.'+table+' drop constraint '+constraint.conname+';');
   statements.push('alter table member_profile.'+table+' add constraint '+constraint.conname+' '+constraint.definition.replace('ARRAY[',"ARRAY['spotify'::text, ")+';');
  }
 }
 if(statements.length){const sql='begin;\n'+statements.join('\n')+'\ncommit;\n';await fs.writeFile('supabase/migrations/20261015170000_member_profile_connection_methods.sql',sql);if(process.argv.includes('--prepare')){await db.query('rollback');console.log('PREPARED_ONLY');await db.end();process.exit(0);}else for(const statement of statements)await db.query(statement);}
 const valid=(await db.query("select member_profile.valid_link('spotify','https://open.spotify.com/user/example') valid")).rows[0].valid;
 if(!valid)throw Error('SPOTIFY_VALIDATION_FAILED');
 const constraints=(await db.query("select conrelid::regclass::text as table_name,pg_get_constraintdef(oid) definition from pg_constraint where conrelid in ('member_profile.proofs'::regclass,'member_profile.connection_flows'::regclass) and conname like '%provider_check'")).rows;
 if(constraints.length!==2||constraints.some(row=>!row.definition.includes("'spotify'::text")))throw Error('CONSTRAINT_VERIFY_FAILED');
 const preserved=(await db.query("select member_profile.valid_link('steam','https://steamcommunity.com/profiles/76561198000000000') steam,not member_profile.valid_link('spotify','https://evil.test/user/example') rejects_bad_host,member_profile.normalize_links('[{\"provider\":\"spotify\",\"label\":\"Example\",\"url\":\"https://open.spotify.com/user/example\"}]'::jsonb,false)->0->>'provider' social_provider")).rows[0];
 if(!preserved.steam||!preserved.rejects_bad_host||preserved.social_provider!=='spotify')throw Error('BOUNDARY_VERIFY_FAILED');
 console.log(JSON.stringify({verifiedConstraints:constraints,validation:preserved}));
 await db.query(process.argv.includes('--check')?'rollback':'commit');console.log(JSON.stringify({status:process.argv.includes('--check')?'DRY_RUN_PASS':'APPLIED',target,connectionMethodsReady:true}));
}catch(error){await db.query('rollback').catch(()=>{});console.error(JSON.stringify({status:'FAIL',code:error.code??'FAILED'}));process.exitCode=1;}finally{await db.end().catch(()=>{});}
