import {spawn,spawnSync} from 'node:child_process';
import {mkdirSync,writeFileSync,renameSync} from 'node:fs';
import {homedir} from 'node:os';
import path from 'node:path';

// Owner opted into production data. Credentials are fetched through the existing
// verified SSH identity and held only in the child process, never written to env files.
const ssh=process.platform==='win32'?path.join(process.env.WINDIR,'System32/OpenSSH/ssh.exe'):'ssh';
const host=process.env.INFIRALS_ORACLE_SSH_HOST||'ubuntu@92.4.89.121';
const args=['-i',process.env.INFIRALS_ORACLE_SSH_KEY||path.join(homedir(),'.ssh/infirals-oracle-20261025-secure'),'-o','IdentitiesOnly=yes','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=15'];
const allow=['NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY','SUPABASE_SECRET_KEY','NEXT_PUBLIC_ACCOUNTS_ENABLED','MEMBER_PROFILE_ENABLED','MEMBER_PROFILE_AUTH_KEY','ESPORTS_STUDIO_ENABLED','NEXT_PUBLIC_TURNSTILE_SITE_KEY','TURNSTILE_SECRET_KEY','ESPORTS_STUDIO_DATABASE_URL','MEMBER_PROFILE_DATABASE_URL','CONTENT_FEEDBACK_DATABASE_URL','ESPORTS_MEDIA_ORIGIN','ESPORTS_MEDIA_TOKEN','ARTICLE_DATABASE_URL','ARTICLE_DATABASE_CA_PEM'];
const remote=spawnSync(ssh,[...args,host,'sudo -n python3 -'],{input:"import json\nd=json.load(open('/etc/infirals/production.json'))\na="+JSON.stringify(allow)+"\nprint(json.dumps({k:d[k] for k in a if k in d}))\n",encoding:'utf8',windowsHide:true,timeout:20000,maxBuffer:65536});
if(remote.status!==0)throw Error('Oracle configuration unavailable. Check the private SSH connection.');
const runtime=JSON.parse(remote.stdout),env={...process.env};
for(const key of allow)if(typeof runtime[key]==='string')env[key]=runtime[key];
const localApi='http://localhost:18080';env.NEXT_PUBLIC_SUPABASE_URL=localApi;env.MEMBER_PROFILE_AUTH_URL=localApi;
for(const key of ['ESPORTS_STUDIO_DATABASE_URL','MEMBER_PROFILE_DATABASE_URL','CONTENT_FEEDBACK_DATABASE_URL','ARTICLE_DATABASE_URL']){
  if(typeof runtime[key]!=='string')continue;
  const url=new URL(runtime[key]);url.hostname='127.0.0.1';url.port='55435';
  for(const key of [...url.searchParams.keys()])if(key.toLowerCase().startsWith('ssl')||key==='options')url.searchParams.delete(key);
  env[key]=url.toString();
}
for(const key of ['ESPORTS_STUDIO_DATABASE_CA_FILE','ESPORTS_STUDIO_DATABASE_CA_PEM','MEMBER_PROFILE_DATABASE_CA_FILE','MEMBER_PROFILE_DATABASE_CA_PEM'])delete env[key];
env.MEMBER_PROFILE_ORIGIN='http://localhost:3001';env.NEXT_PUBLIC_SITE_URL='http://localhost:3001';
env.INFIRALS_ORACLE_SSH_KEY=process.env.INFIRALS_ORACLE_SSH_KEY||path.join(homedir(),'.ssh/infirals-oracle-20261025-secure');
env.ESPORTS_STUDIO_ORIGIN='http://localhost:3001';env.INFIRALS_LOCAL_PROFILE_API='production';
const directory=path.resolve('output/qa/admin-observer');mkdirSync(directory,{recursive:true});
env.INFIRALS_ADMIN_OPS_FILE=path.join(directory,'latest.json');
const tunnel=spawn(ssh,[...args,'-o','ExitOnForwardFailure=yes','-o','ServerAliveInterval=30','-N','-L','127.0.0.1:18080:127.0.0.1:18000','-L','127.0.0.1:55435:127.0.0.1:55432',host],{windowsHide:true,stdio:['ignore','ignore','ignore']});
let app,reader,interval,stopping=false,reading=false;
const stop=()=>{if(stopping)return;stopping=true;clearInterval(interval);reader?.kill();app?.kill();tunnel.kill();};
tunnel.once('exit',()=>{if(!stopping){console.error('Oracle connection closed. Stopping local server.');stop();process.exitCode=1;}});
await new Promise(resolve=>setTimeout(resolve,1000));
if(tunnel.exitCode!==null)throw Error('Private connection unavailable. Check for an existing local server.');
try{const health=await fetch(localApi+'/auth/v1/health',{headers:{apikey:env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY},signal:AbortSignal.timeout(8000)});if(!health.ok)throw Error();}catch{stop();throw Error('Oracle auth gateway unavailable.');}
async function readObservation(){
  if(reading||stopping)return false;reading=true;
  const child=reader=spawn(ssh,[...args,host,'sudo -n cat /var/lib/infirals-admin-observer/latest.json'],{windowsHide:true,stdio:['ignore','pipe','ignore']});
  let value='',excess=false;const timeout=setTimeout(()=>child.kill(),10000);
  child.stdout.on('data',chunk=>{value+=chunk;if(value.length>3*1024*1024){excess=true;child.kill();}});
  return new Promise(resolve=>{child.once('close',code=>{clearTimeout(timeout);reading=false;try{if(code!==0||excess)throw Error();const data=JSON.parse(value);if(data.version!==1||!data.checkedAt)throw Error();writeFileSync(env.INFIRALS_ADMIN_OPS_FILE+'.pending',value,{mode:0o600});renameSync(env.INFIRALS_ADMIN_OPS_FILE+'.pending',env.INFIRALS_ADMIN_OPS_FILE);resolve(true);}catch{resolve(false);}});child.once('error',()=>{clearTimeout(timeout);reading=false;resolve(false);});});
}
// Reading an installed snapshot does not run or install a privileged collector.
if(await readObservation())interval=setInterval(()=>{void readObservation();},15000);
else console.log('Oracle observer not installed; displaying the last saved observation if available.');
console.log('Local code with LIVE Oracle data. Saves, deletes and publishing affect production.');
app=spawn(process.execPath,['node_modules/next/dist/bin/next','dev',...(process.argv.includes('--webpack')?[]:['--turbopack']),'--hostname','127.0.0.1','--port','3001',...process.argv.slice(2)],{env,windowsHide:true,stdio:'inherit'});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{stop();process.exit(0);});
app.once('exit',code=>{stop();process.exitCode=code??0;});
