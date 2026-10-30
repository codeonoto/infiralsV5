import {spawn,spawnSync} from 'node:child_process';
import path from 'node:path';
import nextEnv from '@next/env';
const {loadEnvConfig}=nextEnv;
const ssh=path.join(process.env.WINDIR,'System32/OpenSSH/ssh.exe');
const args=['-i',path.join(process.env.USERPROFILE,'.ssh/infirals-oracle-20261025-secure'),'-o','IdentitiesOnly=yes','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=15'];
const allow=['NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY','SUPABASE_SECRET_KEY','NEXT_PUBLIC_ACCOUNTS_ENABLED','MEMBER_PROFILE_AUTH_KEY','ESPORTS_STUDIO_ENABLED','NEXT_PUBLIC_TURNSTILE_SITE_KEY','TURNSTILE_SECRET_KEY','ESPORTS_STUDIO_DATABASE_URL','MEMBER_PROFILE_DATABASE_URL','CONTENT_FEEDBACK_DATABASE_URL'];
const remote=spawnSync(ssh,[...args,'ubuntu@92.4.89.121','sudo -n python3 -'],{input:"import json\nd=json.load(open('/etc/infirals/production.json'))\na="+JSON.stringify(allow)+"\nprint(json.dumps({k:d[k] for k in a if k in d}))\n",encoding:'utf8',windowsHide:true,timeout:20000,maxBuffer:65536});
if(remote.status!==0)throw Error('Could not read authorized Oracle runtime configuration');
const config=JSON.parse(remote.stdout);
if(process.argv.includes('--keys')){console.log(JSON.stringify({keys:Object.keys(config),objects:Object.fromEntries(Object.entries(config).filter(([,v])=>v&&typeof v==='object').map(([k,v])=>[k,Object.keys(v)]))}));process.exit(0);}
const runtime=config.env??config.environment??config;
loadEnvConfig(process.cwd());
const env={...process.env};
for(const key of ['NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY','SUPABASE_SECRET_KEY','NEXT_PUBLIC_ACCOUNTS_ENABLED','MEMBER_PROFILE_AUTH_KEY','ESPORTS_STUDIO_ENABLED','NEXT_PUBLIC_TURNSTILE_SITE_KEY','TURNSTILE_SECRET_KEY'])if(typeof runtime[key]==='string')env[key]=runtime[key];
const localApi='http://localhost:18080';
env.NEXT_PUBLIC_SUPABASE_URL=localApi;env.MEMBER_PROFILE_AUTH_URL=localApi;
for(const key of ['ESPORTS_STUDIO_DATABASE_URL','MEMBER_PROFILE_DATABASE_URL','CONTENT_FEEDBACK_DATABASE_URL']){
  if(typeof runtime[key]!=='string')continue;
  const url=new URL(runtime[key]);url.hostname='127.0.0.1';url.port='55435';
  for(const k of [...url.searchParams.keys()])if(k.toLowerCase().startsWith('ssl'))url.searchParams.delete(k);
  // Studio's existing authorization query uses SELECT FOR SHARE, which PostgreSQL
  // rejects in a read-only transaction. Keep its normal role/permission checks;
  // the review only opens pages and never invokes a mutation endpoint.
  if(key!=='ESPORTS_STUDIO_DATABASE_URL')url.searchParams.set('options','-c default_transaction_read_only=on');
  env[key]=url.toString();
}
// Never point local writes or media paths at production filesystem locations.
for(const key of ['ESPORTS_STUDIO_DATABASE_CA_FILE','ESPORTS_STUDIO_DATABASE_CA_PEM','MEMBER_PROFILE_DATABASE_CA_FILE','MEMBER_PROFILE_DATABASE_CA_PEM'])delete env[key];
env.MEMBER_PROFILE_ORIGIN='http://localhost:3001';env.NEXT_PUBLIC_SITE_URL='http://localhost:3001';
const tunnel=spawn(ssh,[...args,'-o','ExitOnForwardFailure=yes','-o','ServerAliveInterval=30','-N','-L','127.0.0.1:18080:127.0.0.1:18000','-L','127.0.0.1:55435:127.0.0.1:55432','ubuntu@92.4.89.121'],{windowsHide:true,stdio:['ignore','ignore','pipe']});
let app;let stopping=false;
const stop=()=>{if(stopping)return;stopping=true;app?.kill();tunnel.kill();};
tunnel.once('exit',code=>{if(!stopping){console.error('Private tunnel closed ('+code+').');app?.kill();process.exitCode=1;}});
await new Promise(resolve=>setTimeout(resolve,1500));
if(tunnel.exitCode!==null)throw Error('Private tunnel did not open');
try{const health=await fetch(localApi+'/auth/v1/health',{headers:{apikey:env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY},signal:AbortSignal.timeout(8000)});console.log('Private auth gateway HTTP '+health.status);}catch{stop();throw Error('Private auth gateway unavailable');}
console.log('Temporary Oracle review: loopback-only gateway; read-only profile/feedback DB; Studio authorization row locks retained. UI review must not invoke mutations. Secrets remain in memory; .env.local unchanged.');
app=spawn(process.execPath,['node_modules/next/dist/bin/next','dev','--turbopack','--hostname','127.0.0.1','--port','3001'],{env,windowsHide:true,stdio:'inherit'});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{stop();process.exit(0);});
app.once('exit',code=>{stop();process.exitCode=code??0;});
