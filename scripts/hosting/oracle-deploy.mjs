#!/usr/bin/env node
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync,lstatSync,realpathSync,copyFileSync,renameSync,symlinkSync,statfsSync,unlinkSync} from 'node:fs';
import {spawn,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import http from 'node:http';
import https from 'node:https';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {validateConfig,validateGitEntries,validateSavedRelease,assertTrustedParents,archiveExtractArgs,archivePipeline,shaPattern,upstreamText,releaseTransaction,minecraftBuildLifecycle} from './oracle-deploy-lib.mjs';

if(process.getuid?.()!==0)throw Error('DEPLOY_REQUIRES_ROOT_MANAGER');
const config=validateConfig(JSON.parse(readFileSync('/etc/infirals/deploy.json','utf8')));
for(const directory of ['/etc/infirals','/etc/infirals/slots','/etc/nginx/conf.d',config.root+'/releases',config.root+'/shared',config.buildRoot+'/releases'])assertTrustedParents(directory);
const stateFile=config.root+'/deploy-state.json',mirror=config.root+'/repository.git';
const upstream='/etc/nginx/conf.d/infirals-upstream.conf';
const state=JSON.parse(readFileSync(stateFile,'utf8'));
const originalState=structuredClone(state);
if(!['blue','green'].includes(state.activeSlot)||!state.slots?.[state.activeSlot])throw Error('DEPLOY_STATE_INVALID');
const args=process.argv.slice(2);
if(args.some(value=>!['--retry','--rollback','--status'].includes(value)))throw Error('ARGUMENT_INVALID');
function run(binary,args,options={}) {
  const result=spawnSync(binary,args,{encoding:'utf8',maxBuffer:1024*1024*16,...options});
  if(result.status!==0)throw Error('COMMAND_FAILED: '+binary+' '+args.slice(0,3).join(' '));
  return result.stdout;
}
function atomic(filename,value) {
  const temporary=filename+'.pending';writeFileSync(temporary,value,{mode:0o640});renameSync(temporary,filename);
}
function saveState() {atomic(stateFile,JSON.stringify(state,null,2)+'\n');}
function request(port,route,tls=false) {
  return new Promise((resolve,reject)=>{
    const req=(tls?https:http).request({hostname:'127.0.0.1',port,path:route,servername:'infirals.in',headers:{Host:'infirals.in','X-Forwarded-Proto':'https'},timeout:10000},res=>{
      let text='';res.setEncoding('utf8');res.on('data',chunk=>{if(text.length<2000000)text+=chunk;});res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,text}));
    });req.on('error',reject);req.on('timeout',()=>req.destroy(Error('HEALTH_TIMEOUT')));req.end();
  });
}
async function healthy(port,{tls=false,sha=null}={}) {
  const checks=[['/',200],['/about',200],['/auth',200],['/news',200],['/u/sblock',200],['/api/member-profile',401],['/api/dev/profile-regions',404]];
  for(let attempt=0;attempt<20;attempt++) {
    try {
      for(const [route,status] of checks) {
        const response=await request(port,route,tls);
        if(response.status!==status||sha&&response.headers['x-infirals-release']!==sha)throw Error('HEALTH_RESPONSE_INVALID');
        if(route==='/'&&!response.text.includes('INFIRALS'))throw Error('HEALTH_CONTENT_INVALID');
      }
      return;
    } catch(error) {if(attempt===19)throw error;await delay(1000);}
  }
}
function configureSlot(slot,value) {
  atomic(`/etc/infirals/slots/${slot}.json`,JSON.stringify(value));
  run('chown',['root:infirals',`/etc/infirals/slots/${slot}.json`]);
}
function restoreSlot(slot,snapshot) {
  const filename=`/etc/infirals/slots/${slot}.json`;
  if(snapshot===null) {if(existsSync(filename))unlinkSync(filename);}
  else {atomic(filename,snapshot);run('chown',['root:infirals',filename]);}
}
function bootState(services) {
  return Object.fromEntries(services.map(service=>{
    const result=spawnSync('systemctl',['is-enabled',service],{encoding:'utf8'}),value=result.stdout.trim();
    if(!['enabled','disabled'].includes(value))throw Error('BOOT_STATE_REQUIRES_REVIEW: '+service);
    return [service,value==='enabled'];
  }));
}
function restoreBoot(snapshot) {
  // Restore previously enabled services first, then remove aborted enablements.
  for(const enabled of [true,false])for(const [service,value] of Object.entries(snapshot))if(value===enabled)run('systemctl',[enabled?'enable':'disable',service]);
}
function savedIdentity(saved,slot) {
  if(!saved?.release?.startsWith('/srv/infirals/releases/')||realpathSync(saved.release)!==saved.release)throw Error('SAVED_RELEASE_PATH_INVALID');
  const filename=saved.release+'/release.json',info=lstatSync(filename);
  if(!info.isFile()||info.isSymbolicLink()||info.nlink!==1||info.uid!==0||(info.mode&0o022)!==0)throw Error('SAVED_RELEASE_MANIFEST_UNSAFE');
  return validateSavedRelease(saved,slot,JSON.parse(readFileSync(filename,'utf8')));
}
function switchTo(port,sha) {
  const before=readFileSync(upstream,'utf8');
  atomic(upstream,upstreamText(port,sha));
  try {run('/usr/sbin/nginx',['-t']);run('systemctl',['reload','nginx']);}
  catch(error){atomic(upstream,before);run('/usr/sbin/nginx',['-t']);run('systemctl',['reload','nginx']);throw error;}
}
function validateTree(root,allowedRoot) {
  const rootInfo=lstatSync(root),actualRoot=realpathSync(root);
  if(!rootInfo.isDirectory()||rootInfo.isSymbolicLink()||actualRoot!==allowedRoot&&!actualRoot.startsWith(allowedRoot+'/'))throw Error('BUILD_TREE_ROOT_UNSAFE');
  for(const entry of readdirSync(root,{withFileTypes:true})) {
    const filename=path.join(root,entry.name),info=lstatSync(filename);
    if(info.isSymbolicLink()) {
      const real=realpathSync(filename);
      if(real!==allowedRoot&&!real.startsWith(allowedRoot+'/'))throw Error('BUILD_SYMLINK_ESCAPES_RELEASE');
    } else if(info.isDirectory())validateTree(filename,allowedRoot);
    else if(!info.isFile()||info.nlink!==1)throw Error('BUILD_SPECIAL_FILE_REJECTED');
  }
}
function mergeStatic(source,destination) {
  mkdirSync(destination,{recursive:true,mode:0o755});
  const destinationInfo=lstatSync(destination);
  if(!destinationInfo.isDirectory()||destinationInfo.isSymbolicLink())throw Error('STATIC_STORE_UNSAFE');
  for(const entry of readdirSync(source,{withFileTypes:true})) {
    const from=path.join(source,entry.name),to=path.join(destination,entry.name),info=lstatSync(from);
    if(info.isDirectory())mergeStatic(from,to);
    else if(info.isFile()&&info.nlink===1) {
      if(existsSync(to)) {
        if(!lstatSync(to).isFile()||createHash('sha256').update(readFileSync(from)).digest('hex')!==createHash('sha256').update(readFileSync(to)).digest('hex'))throw Error('STATIC_ASSET_COLLISION');
      } else copyFileSync(from,to);
    } else throw Error('STATIC_ASSET_NOT_REGULAR');
  }
}
async function extract(sha,destination) {
  const git=spawn('git',['--git-dir='+mirror,'archive','--format=tar',sha],{stdio:['ignore','pipe','inherit']});
  const tar=spawn('runuser',['-u','infirals-build','--','tar',...archiveExtractArgs(destination)],{stdio:['pipe','inherit','inherit']});
  await archivePipeline(git,tar);
}
if(args.includes('--status')) {
  console.log(JSON.stringify({activeSlot:state.activeSlot,current:state.slots[state.activeSlot],failedSha:state.failedSha??null,lastResult:state.lastResult??null}));
  process.exit(0);
}
const observed=await request(443,'/',true);
if(observed.status!==200||observed.headers['x-infirals-release']!==state.slots[state.activeSlot].sha)throw Error('LIVE_STATE_MISMATCH_REQUIRES_OPERATOR_REVIEW');
if(args.includes('--rollback')) {
  const previous=state.previous;
  if(!previous||!['blue','green'].includes(previous.slot)||previous.slot===state.activeSlot)throw Error('PREVIOUS_RELEASE_UNAVAILABLE');
  const saved=state.slots[previous.slot];
  if(!saved||saved.sha!==previous.sha||!/^infirals(?:-slot@(blue|green))?$/.test(saved.service))throw Error('ROLLBACK_STATE_INVALID');
  savedIdentity(saved,previous.slot);
  const rollbackSlotFile=`/etc/infirals/slots/${previous.slot}.json`,rollbackSlotBefore=existsSync(rollbackSlotFile)?readFileSync(rollbackSlotFile):null;
  const current=state.slots[state.activeSlot];
  const bootBefore=bootState([current.service,saved.service]);
  const beforeRollback=readFileSync(upstream,'utf8');
  const outcome=await releaseTransaction({
    prepare:async()=>{if(saved.service!=='infirals')configureSlot(previous.slot,{release:saved.release,port:saved.port,sha:saved.sha,candidate:false});run('systemctl',['restart',saved.service]);},
    verifyCandidate:()=>healthy(saved.port),productionCandidate:async()=>{},
    switchUpstream:async()=>switchTo(saved.port,saved.sha),verifyLive:()=>healthy(443,{tls:true,sha:saved.sha}),
    restoreUpstream:async()=>{atomic(upstream,beforeRollback);run('/usr/sbin/nginx',['-t']);run('systemctl',['reload','nginx']);await healthy(443,{tls:true,sha:current.sha});},
    stopCandidate:async()=>{run('systemctl',['stop',saved.service]);},
    restoreCandidateState:async()=>restoreSlot(previous.slot,rollbackSlotBefore),restoreBootState:async()=>restoreBoot(bootBefore),
    commitState:async()=>{run('systemctl',['enable',saved.service]);const oldSlot=state.activeSlot;state.activeSlot=previous.slot;state.previous={slot:oldSlot,sha:current.sha};state.failedSha=current.sha;state.lastResult='rolled-back';state.changedAt=new Date().toISOString();saveState();},
    drainPrevious:async()=>{run('systemctl',['disable',current.service]);await delay(5000);run('systemctl',['stop',current.service]);}
  });
  console.log(JSON.stringify({...outcome,action:'rollback',sha:saved.sha}));process.exit(0);
}
const space=statfsSync(config.root,{bigint:true});
if(space.bavail*space.bsize<10n*1024n**3n)throw Error('DEPLOY_DISK_RESERVE_REQUIRED');
const parentUnit=process.env.INFIRALS_DEPLOY_PARENT_UNIT;
if(!/^infirals-deploy(?:-retry)?\.service$/.test(parentUnit??''))throw Error('DEPLOY_REQUIRES_SYSTEMD_PARENT');
if(run('git',['--git-dir='+mirror,'config','--get','remote.origin.url']).trim()!==config.repository)throw Error('MIRROR_REMOTE_CHANGED');
run('git',['--git-dir='+mirror,'fetch','--no-tags','origin',`+refs/heads/${config.branch}:refs/remotes/origin/production`]);
const sha=run('git',['--git-dir='+mirror,'rev-parse','refs/remotes/origin/production']).trim();
if(!shaPattern.test(sha))throw Error('REMOTE_COMMIT_INVALID');
const active=state.slots[state.activeSlot];
if(active.sha===sha||state.failedSha===sha&&!args.includes('--retry'))process.exit(0);
if(shaPattern.test(active.sha))run('git',['--git-dir='+mirror,'merge-base','--is-ancestor',active.sha,sha]);
validateGitEntries(run('git',['--git-dir='+mirror,'ls-tree','-rz',sha]));
const name=Math.floor(Date.now()/1000)+'-'+sha;
const buildDir=config.buildRoot+'/releases/'+name,release=config.root+'/releases/'+name;
const target=state.activeSlot==='blue'?'green':'blue',port=config.slots[target],service='infirals-slot@'+target;
const before=readFileSync(upstream,'utf8');
const targetSlotFile=`/etc/infirals/slots/${target}.json`,slotBefore=existsSync(targetSlotFile)?readFileSync(targetSlotFile):null;
const bootBefore=bootState([active.service,service]);
// Owner-approved policy: pause Minecraft during a real build, then resume it.
// ExecStopPost also recovers this marker if the manager is killed or times out.
const minecraftResumeMarker='/run/infirals-minecraft-deploy-resume';
const minecraft=minecraftBuildLifecycle({
  isActive:()=>spawnSync('systemctl',['is-active','--quiet','infirals-minecraft.service']).status===0,
  markResume:()=>writeFileSync(minecraftResumeMarker,'resume after website build\n',{mode:0o600,flag:'wx'}),
  stop:()=>run('systemctl',['stop','infirals-minecraft.service']),
  start:()=>run('systemctl',['start','infirals-minecraft.service']),
  hasResumeMarker:()=>existsSync(minecraftResumeMarker),
  removeResumeMarker:()=>unlinkSync(minecraftResumeMarker),
});
try {
  minecraft.pause();
  const outcome=await releaseTransaction({
    prepare:async()=>{
      assertTrustedParents(config.buildRoot+'/releases');assertTrustedParents(config.root+'/releases');
      mkdirSync(buildDir,{mode:0o750});run('chown',['infirals-build:infirals-build',buildDir]);
      await extract(sha,buildDir);
      // The build has its own cgroup. systemd terminates lifecycle/background
      // descendants before returning, so they cannot race the root publication.
      run('systemd-run',['--quiet','--wait','--collect','--pipe','--service-type=exec','--unit=infirals-build-'+name,
        '--uid=infirals-build','--gid=infirals-build','--property=KillMode=control-group','--property=NoNewPrivileges=yes',
        '--property=PartOf='+parentUnit,'--property=RuntimeMaxSec=1500','--property=TimeoutStopSec=15',
        '--property=ProtectSystem=strict','--property=ProtectHome=yes','--property=PrivateTmp=yes','--property=UMask=0077',
        '--property=ReadWritePaths='+buildDir+' /srv/infirals-build/home',
        '--property=InaccessiblePaths=/srv/infirals /etc/infirals/production.json /etc/infirals/git /etc/credstore.encrypted',
        '--property=MemoryMax=5G','--property=TasksMax=512',
        '/usr/local/bin/node','/usr/local/lib/infirals/oracle-deploy-build.mjs',buildDir,sha],{stdio:'inherit'});
      validateTree(buildDir+'/.next/standalone',buildDir);validateTree(buildDir+'/public',buildDir);validateTree(buildDir+'/.next/static',buildDir);
      if(!existsSync(buildDir+'/.next/standalone/server.js'))throw Error('STANDALONE_SERVER_MISSING');
      mkdirSync(release+'/.next',{recursive:true,mode:0o750});
      run('cp',['-a',buildDir+'/.next/standalone',release+'/.next/standalone']);
      mkdirSync(release+'/.next/standalone/public',{recursive:true,mode:0o750});
      run('cp',['-a',buildDir+'/public/.',release+'/.next/standalone/public/']);
      validateTree(release,release);
      const staticRoot=config.root+'/shared/next-static';mergeStatic(buildDir+'/.next/static',staticRoot);
      run('chown',['-R','root:infirals',staticRoot]);run('chmod',['-R','u=rwX,g=rX,o=',staticRoot]);
      const staticLink=release+'/.next/standalone/.next/static';
      if(existsSync(staticLink))throw Error('UNEXPECTED_STANDALONE_STATIC');
      symlinkSync(staticRoot,staticLink);
      writeFileSync(release+'/release.json',JSON.stringify({sha,createdAt:new Date().toISOString()}));
      run('chown',['-R','root:infirals',release]);run('chmod',['-R','u=rwX,g=rX,o=',release]);
      const cache=release+'/.next/standalone/.next/cache';mkdirSync(cache,{recursive:true,mode:0o700});run('chown',['-R','infirals:infirals',cache]);
      configureSlot(target,{release,port,sha,candidate:true});run('systemctl',['restart',service]);
    },
    verifyCandidate:()=>healthy(port),
    productionCandidate:async()=>{configureSlot(target,{release,port,sha,candidate:false});run('systemctl',['restart',service]);await healthy(port);},
    switchUpstream:async()=>switchTo(port,sha),
    verifyLive:()=>healthy(443,{tls:true,sha}),
    restoreUpstream:async()=>{atomic(upstream,before);run('/usr/sbin/nginx',['-t']);run('systemctl',['reload','nginx']);await healthy(443,{tls:true,sha:active.sha});},
    stopCandidate:async()=>{run('systemctl',['stop',service]);},
    restoreCandidateState:async()=>restoreSlot(target,slotBefore),
    restoreBootState:async()=>restoreBoot(bootBefore),
    commitState:async()=>{
      run('systemctl',['enable',service]);
      state.previous={slot:state.activeSlot,sha:active.sha};state.slots[target]={sha,release,port,service};state.activeSlot=target;state.failedSha=null;state.lastResult='deployed';state.changedAt=new Date().toISOString();saveState();
    },
    drainPrevious:async()=>{run('systemctl',['disable',active.service]);await delay(5000);run('systemctl',['stop',active.service]);}
  });
  console.log(JSON.stringify({...outcome,sha,slot:target}));
} catch(error) {
  // If state persistence itself failed, recover the original routing description.
  const saved=JSON.parse(readFileSync(stateFile,'utf8'));
  if(saved.activeSlot===originalState.activeSlot)Object.assign(state,originalState);
  state.failedSha=sha;state.lastResult='failed';state.lastAttemptAt=new Date().toISOString();saveState();
  console.error('Deployment failed; inspect local build journal. Existing production retained or restored.');throw error;
} finally {
  minecraft.resume();
}

