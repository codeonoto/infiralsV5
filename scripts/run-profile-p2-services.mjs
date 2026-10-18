// Disposable native Windows P2 service harness. Never loads the project .env or connects remotely.
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import net from 'node:net';
import {spawn} from 'node:child_process';
import {createHash,createHmac,randomBytes,randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';

const root=path.resolve(import.meta.dirname,'..');
const deletionOnly=process.argv.includes('--account-deletion');
const navigationPreview=process.argv.includes("--account-navigation-preview");
const onboardingDob=process.argv.includes('--onboarding-dob');
const navigationFlow=navigationPreview||onboardingDob||process.argv.includes("--account-navigation");
const p7Full=process.argv.includes('--p7-full');
const p7Operations=process.argv.includes('--p7-operations');
const p7Capacity=p7Operations||process.argv.includes('--p7-capacity')||process.argv.includes('--p7-capacity-smoke');
const p7=p7Full||p7Capacity||process.argv.includes('--p7');
const p6=p7||process.argv.includes('--p6')||process.argv.includes('--p6-focus');
const visitorStatsOnly=process.argv.includes('--visitor-stats');
const autosaveOnly=process.argv.includes('--p4-autosave');
const previewOnly=visitorStatsOnly||autosaveOnly||process.argv.includes('--p4-preview');
const p5=p6||process.argv.includes('--p5')||process.argv.includes('--p5-regressions');
const p5Regressions=p7Full||(!p7&&p6&&!process.argv.includes('--p6-focus'))||process.argv.includes('--p5-regressions');
const p4=navigationFlow||p5||previewOnly||process.argv.includes('--p4');
const p3=p4||deletionOnly||process.argv.includes('--p3');
const appPort=navigationPreview?3001:p7?3006:p6?3005:p5?3004:p4?3003:3002;
const appOrigin=navigationPreview?`http://localhost:${appPort}`:`http://127.0.0.1:${appPort}`;
const source=path.join(root,'output','qa','p2-services');
const folder=await fs.mkdtemp(path.join(os.tmpdir(),'infirals-p2-services-'));
const ports={database:55439,gateway:55440,auth:55441,rest:55442,storage:55443,s3:55444};
async function availablePort() {const listener=net.createServer();await new Promise(resolve=>listener.listen(0,'127.0.0.1',resolve));const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));return port;}
// Test services never take over an existing workspace listener.
for (const key of Object.keys(ports)) ports[key]=await availablePort();
ports.storageAdmin=await availablePort();
const password=randomUUID(), secret=randomBytes(48).toString('hex');
const jwt=role=>{
  const header=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url');
  const payload=Buffer.from(JSON.stringify({role,iss:'supabase',iat:Math.floor(Date.now()/1000),exp:Math.floor(Date.now()/1000)+3600})).toString('base64url');
  return header+'.'+payload+'.'+createHmac('sha256',secret).update(header+'.'+payload).digest('base64url');
};
const anon=jwt('anon'),service=jwt('service_role');
const database=`postgresql://postgres:${password}@127.0.0.1:${ports.database}/postgres`;
const adapterPassword=randomUUID();
const adapterDatabase=`postgresql://profile_p3_adapter:${adapterPassword}@127.0.0.1:${ports.database}/postgres`;
const children=[];
const suites=[];
const logs=[];
const baseEnv=Object.fromEntries(Object.entries(process.env).filter(([key])=>['PATH','SYSTEMROOT','SYSTEMDRIVE','WINDIR','COMSPEC','TEMP','TMP','USERPROFILE','LOCALAPPDATA','APPDATA','PROGRAMDATA'].includes(key.toUpperCase())));
async function start(label,exe,args,env,cwd=source) {
  const log=await fs.open(path.join(folder,label+'.log'),'a');logs.push(log);
  const child=spawn(exe,args,{cwd,env:{...baseEnv,...env},windowsHide:true,stdio:['ignore',log.fd,log.fd]});children.push(child);
  child.on('error',error=>console.error(label+' spawn failed: '+error.code)); return child;
}
async function wait(url,label,child,accepted=[]) {
  for(let i=0;i<90;i++) {
    if(child?.exitCode!==null&&child?.exitCode!==undefined) throw new Error(label+' exited; inspect its ignored local runtime log.');
    try {const response=await fetch(url);if(response.ok||accepted.includes(response.status)) return;} catch{}
    await new Promise(resolve=>setTimeout(resolve,500));
  }
  throw new Error(label+' did not become healthy; inspect ignored local runtime log.');
}
const postgres=new EmbeddedPostgres({databaseDir:path.join(folder,'database'),user:'postgres',password,port:ports.database,persistent:true,initdbFlags:['--encoding=UTF8'],postgresFlags:['-c','listen_addresses=127.0.0.1'],onLog:()=>{},onError:()=>{}});
let db,gateway,s3,started=false;
let failed=false;
try {
  await postgres.initialise();await postgres.start();started=true;
  db=new pg.Client({connectionString:database});await db.connect();
  await db.query(`create role anon nologin;create role authenticated nologin;create role service_role nologin bypassrls;
    create schema auth;create schema extensions;
    create extension if not exists "uuid-ossp" with schema extensions;
    create function auth.uid() returns uuid language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claim.sub',true),''),(nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub'))::uuid $$;
    create function auth.role() returns text language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claim.role',true),''),(nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'role')) $$;
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
    grant usage on schema auth,extensions,public to anon,authenticated,service_role;
    grant execute on all functions in schema auth to anon,authenticated,service_role;`);
  const auth=await start('auth',path.join(source,'auth.exe'),[],{
    GOTRUE_DB_DRIVER:'postgres',DATABASE_URL:database+'?search_path=auth,extensions,public',GOTRUE_DB_DATABASE_URL:database+'?search_path=auth,extensions,public',DB_NAMESPACE:'auth',
    API_EXTERNAL_URL:`http://127.0.0.1:${ports.gateway}/auth/v1`,GOTRUE_API_HOST:'127.0.0.1',PORT:String(ports.auth),GOTRUE_API_PORT:String(ports.auth),
    GOTRUE_SITE_URL:(p6||navigationFlow)?appOrigin:'http://localhost:3001',GOTRUE_JWT_SECRET:secret,GOTRUE_JWT_EXP:'3600',GOTRUE_JWT_AUD:'authenticated',GOTRUE_JWT_DEFAULT_GROUP_NAME:'authenticated',GOTRUE_JWT_ADMIN_ROLES:'service_role',GOTRUE_MAILER_AUTOCONFIRM:'true',GOTRUE_EXTERNAL_EMAIL_ENABLED:'true',GOTRUE_DISABLE_SIGNUP:'false',GOTRUE_LOG_LEVEL:'error',GOTRUE_SECURITY_REFRESH_TOKEN_REUSE_INTERVAL:'10',
    // Hosted gateways normally handle apikey CORS. Let the actual local Auth
    // service admit the browser client's transport headers, without mocking Auth.
    ...((p6||navigationFlow)?{GOTRUE_CORS_ALLOWED_HEADERS:'apikey,x-supabase-client-platform,x-supabase-client-platform-version,x-supabase-client-runtime,x-supabase-client-runtime-version'}:{}),
  },path.join(source,'auth'));
  await wait(`http://127.0.0.1:${ports.auth}/health`,'Auth',auth);console.log('Auth healthy');
  // GoTrue's historical initial migration installs singular-claim helpers. Restore the
  // current Supabase JWT helper shape required by modern PostgREST's request.jwt.claims.
  await db.query(`create or replace function auth.uid() returns uuid language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claim.sub',true),''),(nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub'))::uuid $$;
    create or replace function auth.role() returns text language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claim.role',true),''),(nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'role')) $$;`);
  const require=createRequire(path.join(source,'storage','package.json'));
  const S3rver=require('s3rver');
  await fs.mkdir(path.join(folder,'objects'),{recursive:true});
  s3=new S3rver({port:ports.s3,address:'127.0.0.1',silent:true,directory:path.join(folder,'objects'),configureBuckets:[{name:'p2-local'}]});await s3.run();
  const storage=await start('storage',process.execPath,[path.join(source,'storage','dist','start','server.js')],{
    NODE_ENV:'production',SERVER_HOST:'127.0.0.1',SERVER_PORT:String(ports.storage),SERVER_ADMIN_PORT:String(ports.storageAdmin),PORT:String(ports.storage),
    DATABASE_URL:database,DATABASE_POOL_URL:'',DATABASE_SEARCH_PATH:'storage,public,extensions',DATABASE_MAX_CONNECTIONS:'10',
    AUTH_JWT_SECRET:secret,PGRST_JWT_SECRET:secret,ANON_KEY:anon,SERVICE_KEY:service,AUTH_ENCRYPTION_KEY:randomBytes(32).toString('hex'),
    STORAGE_BACKEND:'s3',STORAGE_S3_BUCKET:'p2-local',STORAGE_S3_ENDPOINT:`http://127.0.0.1:${ports.s3}`,STORAGE_S3_FORCE_PATH_STYLE:'true',STORAGE_S3_REGION:'us-east-1',AWS_ACCESS_KEY_ID:'S3RVER',AWS_SECRET_ACCESS_KEY:'S3RVER',
    DB_INSTALL_ROLES:'false',DB_ANON_ROLE:'anon',DB_AUTHENTICATED_ROLE:'authenticated',DB_SERVICE_ROLE:'service_role',DB_SUPER_USER:'postgres',
    PG_QUEUE_ENABLE:'false',ENABLE_QUEUE_EVENTS:'false',MULTI_TENANT:'false',TENANT_ID:'p2-local',WORKERS_NUM:'1',VECTOR_ENABLED:'false',VECTOR_STORE_MIGRATIONS_ENABLED:'false',TRACING_ENABLED:'false',LOG_LEVEL:'error',UPLOAD_FILE_SIZE_LIMIT:'15728640',
  },path.join(source,'storage'));
  await wait(`http://127.0.0.1:${ports.storage}/status`,'Storage',storage);console.log('Storage healthy');
  await db.query('grant usage on schema storage to anon,authenticated,service_role;grant all on all tables in schema storage to anon,authenticated,service_role;grant all on all sequences in schema storage to anon,authenticated,service_role;');
  // Onboarding migration is applied ONLY in this fresh database.
  await db.query(await fs.readFile(path.join(root,'supabase','migrations','202610110001_account_profiles.sql'),'utf8'));
  await db.query(await fs.readFile(path.join(root,'supabase','migrations','20261016190000_account_onboarding_birthdate.sql'),'utf8'));
  if(!p7) {
    await db.query(await fs.readFile(path.join(root,'supabase','migrations','20261014032728_member_profile_p2.sql'),'utf8'));
    if(p3) await db.query(await fs.readFile(path.join(root,'supabase','migrations','20261014043709_member_profile_p3_boundary.sql'),'utf8'));
  }
  if(p7) {
    const {profileApplyPackage}=await import('./profile-p7-apply-package.mjs');
    const reviewed=await profileApplyPackage();
    await db.query(reviewed.sql);
    if(p7Capacity) await db.query(await fs.readFile(path.join(root,'supabase','migrations','20261014145200_member_profile_finalized_media_charge.sql'),'utf8'));
    await db.query(await fs.readFile(path.join(root,'supabase','migrations','20261014213000_member_profile_dob_calendar_only.sql'),'utf8'));
    const held=(await db.query('select enabled,maintenance_enabled from member_profile.release_settings where singleton')).rows[0];
    if(held.enabled||held.maintenance_enabled)throw new Error('Atomic apply did not preserve hold');
    await fs.writeFile(path.join(root,'docs/accounts/profile/evidence/p7-atomic-apply-local-20261014.json'),JSON.stringify({date:'2026-10-14',status:'PASS',scope:'Fresh disposable local PostgreSQL only; no hosted apply',bundleSha256:reviewed.sha256,artifacts:reviewed.artifacts,releaseHold:held,onboardingRerun:'Only fresh isolated baseline; hosted onboarding never included in bundle'},null,2)+'\n');
    // Explicitly synthetic caps. Live settings retain disabled/NULL defaults.
    await db.query('update member_profile.release_settings set enabled=true,public_requests_hour=1000000,egress_bytes_month=1000000000,processing_global_hour=100000,private_data_bytes=100000000,receipt_bytes=80000000,cleanup_batch=10;');
    await fs.mkdir(path.join(root,'docs','accounts','profile','evidence','p7-full-run'),{recursive:true});
  }
  await db.query(await fs.readFile(path.join(root,'supabase','migrations','20261015060000_member_profile_notifications_gallery.sql'),'utf8'));
  if(p3) await db.query(await fs.readFile(path.join(root,'supabase','migrations','20261015085257_member_profile_upload_admission_accounting.sql'),'utf8'));
  if(p3) await db.query(await fs.readFile(path.join(root,'supabase','migrations','20261015100000_member_profile_public_game_statistics.sql'),'utf8'));
  if(p3) await db.query(await fs.readFile(path.join(root,'supabase','migrations','20261015124500_member_profile_connection_flows.sql'),'utf8'));
  if(p3) await db.query(await fs.readFile(path.join(root,'supabase','migrations','20261015160000_member_profile_discord_signin_visibility.sql'),'utf8'));
  if(p3) await db.query(await fs.readFile(path.join(root,'supabase','migrations','20261015120407_member_profile_email_signin_capability.sql'),'utf8'));
  if(p3) await db.query(await fs.readFile(path.join(root,'supabase','migrations','20261015121526_member_profile_account_deletion.sql'),'utf8'));
  if(deletionOnly) await db.query(await fs.readFile(path.join(root,'supabase','migrations','20261017051928_account_deletion_email_outbox.sql'),'utf8'));
  if(p3) await db.query(await fs.readFile(path.join(root,'supabase','migrations','20261015125442_member_profile_sessions_notifications_defaults.sql'),'utf8'));
  if(onboardingDob||deletionOnly) await db.query(await fs.readFile(path.join(root,'supabase','migrations','20261015161000_member_profile_manual_counts.sql'),'utf8'));
  if(onboardingDob) await db.query(await fs.readFile(path.join(root,'supabase','migrations','20261017200000_member_profile_onboarding_overview.sql'),'utf8'));
  if(onboardingDob) await db.query(await fs.readFile(path.join(root,'supabase','migrations','20261017201000_member_profile_initial_visibility.sql'),'utf8'));
  if(p3) await db.query(`create role profile_p3_adapter login noinherit password '${adapterPassword}';grant authenticated,service_role to profile_p3_adapter;`);
  await db.query(`update member_profile.budgets set requests_per_member_hour=10000,requests_global_hour=100000,storage_per_member_bytes=50000000,storage_global_bytes=100000000,staging_per_member=5,staging_ttl=interval '24 hours',uploads_per_member_day=100;`);
  const rest=await start('postgrest',path.join(source,'postgrest','postgrest.exe'),[],{
    PATH:path.join(root,'node_modules','@embedded-postgres','windows-x64','native','bin')+path.delimiter+process.env.PATH,
    PGRST_DB_URI:database,PGRST_DB_SCHEMAS:'public',PGRST_DB_EXTRA_SEARCH_PATH:'public,extensions',PGRST_DB_ANON_ROLE:'anon',PGRST_JWT_SECRET:secret,PGRST_SERVER_HOST:'127.0.0.1',PGRST_SERVER_PORT:String(ports.rest),PGRST_LOG_LEVEL:'error',PGRST_DB_POOL:'5',
  });
  await wait(`http://127.0.0.1:${ports.rest}/`,'PostgREST',rest);console.log('PostgREST healthy');
  gateway=http.createServer((req,res)=>{
    const route=[['/auth/v1',ports.auth],['/rest/v1',ports.rest],['/storage/v1',ports.storage]].find(([prefix])=>req.url.startsWith(prefix));
    if(!route){res.writeHead(404);res.end();return;}
    const upstream=http.request({hostname:'127.0.0.1',port:route[1],method:req.method,path:req.url.slice(route[0].length)||'/',headers:req.headers},reply=>{res.writeHead(reply.statusCode,reply.headers);reply.pipe(res);});
    upstream.on('error',()=>{res.writeHead(503);res.end();});req.pipe(upstream);
  });
  await new Promise(resolve=>gateway.listen(ports.gateway,'127.0.0.1',resolve));
  if(p3&&!deletionOnly) {
    const appEnvironment={
      NODE_ENV:navigationPreview?'development':'production',MEMBER_PROFILE_ENABLED:'true',MEMBER_PROFILE_DATABASE_URL:adapterDatabase,MEMBER_PROFILE_AUTH_URL:`http://127.0.0.1:${ports.gateway}`,MEMBER_PROFILE_AUTH_KEY:anon,MEMBER_PROFILE_STORAGE_KEY:service,MEMBER_PROFILE_ORIGIN:appOrigin,MEMBER_PROFILE_ISOLATED_TEST:'yes',MEMBER_PROFILE_TEST_MODERATION:'approve',
      SUPABASE_SECRET_KEY:service,ACCOUNT_DELETION_WORKER_ENABLED:'false',ACCOUNT_DELETION_WORKER_SECRET:'',
      ...(p4?{MEMBER_PROFILE_TEST_DIST:p7?'p7':p6?'p6':p5?'p5':'yes',NEXT_PUBLIC_ACCOUNTS_ENABLED:'true',NEXT_PUBLIC_SUPABASE_URL:`http://127.0.0.1:${ports.gateway}`,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:anon,NEXT_PUBLIC_TURNSTILE_SITE_KEY:'1x00000000000000000000AA'}:{}),
    };
    if(p4&&!navigationPreview) {
      // Compile public Auth values against THIS disposable stack, never hosted .env values.
      // Use a production runtime to avoid competing dev watchers on the shared checkout.
      const before=await fs.readFile(path.join(root,'next-env.d.ts'));
      const beforeConfig=await fs.readFile(path.join(root,'tsconfig.json'));
      try {
        const build=await start('next-p4-build',process.execPath,[path.join(root,'node_modules','next','dist','bin','next'),'build'],appEnvironment,root);
        const code=await new Promise(resolve=>build.on('exit',resolve));if(code!==0)throw new Error('P4 isolated build failed; inspect its local log');
      } finally {await fs.writeFile(path.join(root,'next-env.d.ts'),before);await fs.writeFile(path.join(root,'tsconfig.json'),beforeConfig);}
    }
    const app=await start('next-p3',process.execPath,[path.join(root,'node_modules','next','dist','bin','next'),navigationPreview?'dev':'start','--hostname','127.0.0.1','--port',String(appPort)],appEnvironment,root);
    await wait(`http://127.0.0.1:${appPort}/api/member-profile`,'Next profile',app,[401]);
    if(p4) {
      ports.missingConfiguration=await availablePort();ports.featureOff=await availablePort();
      for(const [label,port,changes,status] of [['missing-configuration',ports.missingConfiguration,{MEMBER_PROFILE_DATABASE_URL:''},503],['feature-off',ports.featureOff,{MEMBER_PROFILE_ENABLED:'false'},404]]) {
        const server=await start('next-p4-'+label,process.execPath,[path.join(root,'node_modules','next','dist','bin','next'),'start','--hostname','127.0.0.1','--port',String(port)],{...appEnvironment,...changes,MEMBER_PROFILE_ORIGIN:`http://127.0.0.1:${port}`},root);
        await wait(`http://127.0.0.1:${port}/api/member-profile`,label,server,[status]);
      }
    }
  }
  const test=spawn(process.execPath,[...(p3?['--conditions=react-server']:[]),path.join(root,'tests',deletionOnly?'account-deletion-services.spec.mjs':visitorStatsOnly?'profile-visitor-statistics.spec.mjs':onboardingDob?'account-onboarding-birthdate-services.spec.mjs':navigationFlow?'account-profile-navigation.spec.mjs':p7?'profile-p7-readiness.spec.mjs':p6?'profile-p6-acceptance.spec.mjs':p5?'profile-p5-visitor.spec.mjs':p4?'profile-p4-editor.spec.mjs':p3?'profile-p3-api.spec.mjs':'profile-p2-supabase.spec.mjs')],{cwd:root,windowsHide:true,stdio:'inherit',env:{...baseEnv,...(navigationPreview?{ACCOUNT_NAVIGATION_PREVIEW:'yes'}:{}),P2_SUPABASE_TEST_URL:`http://127.0.0.1:${ports.gateway}`,P2_SUPABASE_TEST_DB_URL:database,P2_SUPABASE_TEST_ANON_KEY:anon,P2_SUPABASE_TEST_SERVICE_KEY:service,P2_DISPOSABLE_TEST_WRITES:'yes',P3_API_TEST_URL:p3?appOrigin:'',P3_ADAPTER_TEST_DB_URL:p3?adapterDatabase:'',P3_TEST_JWT_SECRET:p3?secret:'',...(p4?{P4_AUTOSAVE_ONLY:autosaveOnly?'yes':'no',P4_PREVIEW_ONLY:previewOnly?'yes':'no',P4_MISSING_CONFIG_URL:`http://127.0.0.1:${ports.missingConfiguration}`,P4_FEATURE_OFF_URL:`http://127.0.0.1:${ports.featureOff}`}:{})}});
  const exit=await new Promise(resolve=>test.on('exit',resolve));suites.push({file:deletionOnly?'account-deletion-services.spec.mjs':visitorStatsOnly?'profile-visitor-statistics.spec.mjs':onboardingDob?'account-onboarding-birthdate-services.spec.mjs':navigationFlow?'account-profile-navigation.spec.mjs':p7?'profile-p7-readiness.spec.mjs':p6?'profile-p6-acceptance.spec.mjs':p5?'profile-p5-visitor.spec.mjs':p4?'profile-p4-editor.spec.mjs':p3?'profile-p3-api.spec.mjs':'profile-p2-supabase.spec.mjs',exitCode:exit});if(exit!==0) failed=true;
  if((visitorStatsOnly||p5Regressions||p7Capacity&&!process.argv.includes('--p7-capacity-smoke')) && !failed) {
    for(const file of visitorStatsOnly?['profile-p3-api.spec.mjs']:p7Operations?['profile-p7-operations.spec.mjs','profile-p3-api.spec.mjs']:p7Capacity?['profile-p3-api.spec.mjs']:[...(p7Full?['profile-p6-acceptance.spec.mjs']:[]),...(p6?['accounts.spec.mjs','account-profile.spec.mjs','profile-p5-visitor.spec.mjs']:[]),'profile-p4-editor.spec.mjs','profile-p3-api.spec.mjs',...(p6?['profile-p2-supabase.spec.mjs']:[])]) {
      const regression=spawn(process.execPath,['--conditions=react-server',path.join(root,'tests',file)],{cwd:root,windowsHide:true,stdio:'inherit',env:{...baseEnv,...(p7?{PROFILE_TEST_EVIDENCE_DIR:'docs/accounts/profile/evidence/p7-full-run'}:{}),ACCOUNTS_TEST_URL:appOrigin,TEST_BASE_URL:appOrigin,P2_SUPABASE_TEST_URL:`http://127.0.0.1:${ports.gateway}`,P2_SUPABASE_TEST_DB_URL:database,P2_SUPABASE_TEST_ANON_KEY:anon,P2_SUPABASE_TEST_SERVICE_KEY:service,P2_DISPOSABLE_TEST_WRITES:'yes',P3_API_TEST_URL:appOrigin,P3_ADAPTER_TEST_DB_URL:adapterDatabase,P3_TEST_JWT_SECRET:secret,P4_MISSING_CONFIG_URL:`http://127.0.0.1:${ports.missingConfiguration}`,P4_FEATURE_OFF_URL:`http://127.0.0.1:${ports.featureOff}`}});
      const code=await new Promise(resolve=>regression.on('exit',resolve));suites.push({file,exitCode:code});if(code!==0){failed=true;break;}
    }
  }
  if(failed) console.log('Disposable runtime logs:',folder);
  const versions={auth:{version:'v2.197.0',commit:'4eee58f',adaptation:'Removed Linux SO_REUSEPORT socket-startup option for native Windows; authentication logic unchanged'},postgrest:{version:'16.4'},storage:{version:'v1.81.5',commit:'03a68fa7d4871ac4c87b46d003863f0bee2b5337',adaptation:'Disabled unused Windows-incompatible file backend import; S3/HTTP/JWT/RLS logic unchanged'},objectBackend:{name:'s3rver',version:'3.7.1',purpose:'Test-only local S3-compatible physical object backing store; not a hosted S3/provider test'},postgres:'17.4'};
  await fs.writeFile(path.join(root,'docs','accounts','profile','evidence',onboardingDob?'account-onboarding-birthdate-environment-20261016.json':navigationFlow?'account-profile-navigation-environment-20261015.json':p7?'p7-service-environment-20261014.json':p6?(p5Regressions?'p6-service-environment-20261014.json':'p6-focused-environment-20261014.json'):p5?'p5-service-environment-20261014.json':previewOnly?'p4-preview-environment-20261014.json':p4?'p4-service-environment-20261014.json':p3?'p3-service-environment-20261014.json':'p2-service-environment-20261014.json'),JSON.stringify({date:onboardingDob?'2026-10-16':navigationFlow?'2026-10-15':'2026-10-14',passed:!failed,...(onboardingDob?{suites,origin:appOrigin}:{}),...(p6?{phase:p7?'P7':'P6',mode:p7?(p7Full?'preparation-and-full-regressions':'preparation-smoke'):p5Regressions?'full':'focused-only',suites,origin:appOrigin,buildOutput:p7?'.next-profile-p7':'.next-profile-p6',runtimeDirectory:folder,authCors:'Actual GoTrue configured to allow browser apikey and client transport headers; no mocked Auth',captcha:'Disabled in disposable Auth; synthetic test token/widget is not production CAPTCHA proof'}:{}),versions,ports:{...ports,...(p3?{app:appPort}:{})},network:p6?'Service listeners and Auth/database/Storage operations use the disposable loopback stack. Browsers may request public fonts/assets, an official Spotify iframe or test-key CAPTCHA; no hosted Supabase data or provider account configuration/mutations.':'All service listeners bound to loopback; dedicated server environment, no hosted project/provider requests',migration:p3?'P2 plus 20261014043709_member_profile_p3_boundary.sql':'20261014032728_member_profile_p2.sql',cleanup:'Own synthetic Auth users and object removed; all disposable service processes stopped after run',launchBudgets:'TBD; disposable synthetic values only'},null,2)+'\n');
  if(p5Regressions&&!p6)await fs.copyFile(path.join(root,'docs','accounts','profile','evidence','p5-service-environment-20261014.json'),path.join(root,'docs','accounts','profile','evidence','p5-regression-environment-20261014.json'));
  if(p7Capacity) {
    const report=JSON.parse(await fs.readFile(path.join(root,'docs/accounts/profile/evidence/p7-service-environment-20261014.json'),'utf8'));
    const artifact='supabase/migrations/20261014145200_member_profile_finalized_media_charge.sql';
    report.mode=p7Operations?'operations-and-physical-recovery':'capacity-accounting-'+(process.argv.includes('--p7-capacity-smoke')?'smoke':'affected-regressions');
    report.additionalMigration={file:artifact,sha256:createHash('sha256').update(await fs.readFile(path.join(root,artifact))).digest('hex'),scope:'Fresh isolated database only; not hosted applied'};
    await fs.writeFile(path.join(root,'docs/accounts/profile/evidence',p7Operations?'p7-operations-service-environment-20261014.json':process.argv.includes('--p7-capacity-smoke')?'p7-capacity-service-environment-20261014.json':'p7-capacity-regression-environment-20261014.json'),JSON.stringify(report,null,2)+'\n');
  }
  if(!failed)console.log((p7?'P7 preparation smoke':p6?'P6 acceptance'+(p5Regressions?' and full service regressions':' focused checks'):p5?'P5 visitor'+(p5Regressions?' plus P4/P3 regressions':''):p3?'P3 API':'P2 real Auth/PostgREST/Storage')+' service checks passed.');
} catch(error) {failed=true;console.error('P2 service harness:',error.message);console.log('Runtime logs:',folder);}
finally {
  if(gateway) await new Promise(resolve=>gateway.close(resolve));
  for(const child of children)if(child.exitCode===null)child.kill();
  await Promise.allSettled(children.map(child=>child.exitCode!==null?Promise.resolve():new Promise(resolve=>child.on('exit',resolve))));
  if(s3)await s3.close();if(db)await db.end();if(started)await postgres.stop();for(const log of logs)await log.close();
}
process.exit(failed?1:0);




