import path from 'node:path';
import {lstatSync,realpathSync} from 'node:fs';
import {pipeline} from 'node:stream/promises';

export const shaPattern=/^[0-9a-f]{40}$/;
export function minecraftBuildLifecycle({isActive,markResume,stop,start,hasResumeMarker,removeResumeMarker}) {
  return {
    pause() {
      if(!isActive())return;
      markResume();
      stop();
      if(isActive())throw Error('MINECRAFT_STOP_REQUIRED_BEFORE_BUILD');
    },
    resume() {
      if(!hasResumeMarker())return;
      start();
      removeResumeMarker();
    },
  };
}
export function archiveExtractArgs(destination) {
  // GNU tar normally closes stdin at the archive's zero-block marker. Read the
  // complete Git stream, including its padding, before closing the pipe.
  return ['-xf','-','--ignore-zeros','--no-same-owner','--no-same-permissions','-C',destination];
}
export async function archivePipeline(producer,consumer) {
  const exited=child=>new Promise((resolve,reject)=>{child.once('error',reject);child.once('exit',(code,signal)=>code===0?resolve():reject(Error('ARCHIVE_EXTRACTION_FAILED: '+(signal??code))));});
  await Promise.all([pipeline(producer.stdout,consumer.stdin),exited(producer),exited(consumer)]);
}
// Check every ancestor. A build-owned parent would let an npm lifecycle process
// rename the leaf after validation and redirect a later privileged write.
export function assertTrustedParents(directory,{stat=lstatSync,realpath=realpathSync}={}) {
  if(!directory.startsWith('/')||path.posix.normalize(directory)!==directory)throw Error('TRUSTED_PARENT_PATH_INVALID');
  const ancestors=['/'];
  for(const segment of directory.split('/').filter(Boolean))ancestors.push(path.posix.join(ancestors.at(-1),segment));
  for(const filename of ancestors) {
    const info=stat(filename);
    if(!info.isDirectory()||info.isSymbolicLink()||info.uid!==0||(info.mode&0o022)!==0||realpath(filename)!==filename)throw Error('TRUSTED_PARENT_UNSAFE: '+filename);
  }
}
export function validateConfig(value) {
  if(!value||value.repository!=='git@github.com:codeonoto/infiralsV5.git'||value.branch!=='codex/oracle-production')throw Error('DEPLOY_TARGET_INVALID');
  if(value.origin!=='https://infirals.in'||value.root!=='/srv/infirals'||value.buildRoot!=='/srv/infirals-build')throw Error('DEPLOY_PATH_INVALID');
  if(!value.slots||value.slots.blue!==3100||value.slots.green!==3101)throw Error('DEPLOY_SLOTS_INVALID');
  return value;
}
export function validateGitEntries(output) {
  const files=[];
  for(const record of output.split('\0').filter(Boolean)) {
    const match=/^(100644|100755) blob [0-9a-f]{40}\t(.+)$/.exec(record);
    if(!match)throw Error('UNSUPPORTED_GIT_ENTRY');
    const filename=match[2],segments=filename.split('/');
    if(filename.startsWith('/')||filename.includes('\\')||segments.some(part=>!part||part==='.'||part==='..')||path.posix.normalize(filename)!==filename)throw Error('UNSAFE_GIT_PATH');
    if(segments.some(part=>['.git','node_modules','.next','output'].includes(part))||segments.some(part=>part.startsWith('.env')&&part!=='.env.example')||/\.(?:pem|ppk|p12|pfx|key)$/i.test(filename))throw Error('PRIVATE_OR_GENERATED_FILE');
    files.push(filename);
  }
  for(const required of ['package-lock.json','next.config.ts','tests/profile-disk-storage.test.mjs'])if(!files.includes(required))throw Error('REQUIRED_DEPLOY_FILE_MISSING: '+required);
  return files;
}
export function publicBuildConfig(config,sha) {
  if(!shaPattern.test(sha))throw Error('COMMIT_INVALID');
  // These identifiers and switches are public page configuration. Runtime
  // credentials remain excluded from the isolated prerender/build environment.
  const publicAdvertisingNames=new Set(['ADSENSE_PUBLISHER_ID','ADSENSE_ARTICLE_SLOT','ADSENSE_SERVING_ENABLED','ADSENSE_CONSENT_READY']);
  const result={};
  for(const [key,value] of Object.entries(config)) {
    if(!key.startsWith('NEXT_PUBLIC_')&&!publicAdvertisingNames.has(key))throw Error('BUILD_CONFIG_CONTAINS_PRIVATE_NAME: '+key);
    if(typeof value!=='string')throw Error('BUILD_CONFIG_INVALID');
    result[key]=value;
  }
  if(!result.NEXT_PUBLIC_SUPABASE_URL||!result.NEXT_PUBLIC_SUPABASE_ANON_KEY&&!result.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)throw Error('PUBLIC_AUTH_CONFIG_MISSING');
  return {...result,NODE_ENV:'production',NEXT_PUBLIC_HOSTING_PLATFORM:'oracle',INFIRALS_BUILD_WEBPACK:'yes',NEXT_TELEMETRY_DISABLED:'1',DEPLOYMENT_VERSION:sha};
}
export function buildCommandPlan(nodeExecutable) {
  return [['npm',['ci','--include=dev','--no-audit','--no-fund']],[nodeExecutable,['scripts/hosting/apply-next-font-url-compat.mjs']],['npm',['run','lint']],['npm',['run','typecheck']],[nodeExecutable,['--conditions=react-server','--test','tests/profile-disk-storage.test.mjs']],['npm',['run','build','--','--webpack']]];
}
export function productionNextConfig(source,sha) {
  if(!shaPattern.test(sha))throw Error('COMMIT_INVALID');
  if(!/output:\s*["']standalone["']/.test(source))throw Error('STANDALONE_CONFIG_REQUIRED');
  const anchor='const config: NextConfig = {';
  if(source.split(anchor).length!==2)throw Error('NEXT_CONFIG_FORMAT_UNRECOGNIZED');
  // Reject custom properties rather than silently overriding a future config.
  // Literal validated SHAs do not depend on the runtime process environment.
  if(/\b(?:deploymentId|generateBuildId)\b/.test(source))throw Error('BUILD_ID_CONFIG_CONFLICT');
  return source.replace(anchor,anchor+`\n  deploymentId: "${sha}",\n  generateBuildId: async () => "${sha}",`);
}
export function upstreamText(port,sha) {
  if(![3100,3101].includes(port)||!shaPattern.test(sha)&&sha!=='migration-20261026')throw Error('UPSTREAM_INVALID');
  return `upstream infirals_app { server 127.0.0.1:${port}; keepalive 16; }\nmap $host $infirals_release { default "${sha}"; }\n`;
}
export function validateSavedRelease(saved,slot,manifest) {
  if(!['blue','green'].includes(slot)||!saved||saved.port!==(slot==='blue'?3100:3101)||manifest?.sha!==saved.sha)throw Error('SAVED_RELEASE_IDENTITY_INVALID');
  const legacy=saved.sha==='migration-20261026';
  if(legacy) {
    if(slot!=='blue'||saved.service!=='infirals'||saved.release!=='/srv/infirals/releases/migration-20261026')throw Error('LEGACY_RELEASE_IDENTITY_INVALID');
  } else if(!shaPattern.test(saved.sha)||saved.service!=='infirals-slot@'+slot||!new RegExp('^/srv/infirals/releases/\\d{10}-'+saved.sha+'$').test(saved.release))throw Error('SAVED_RELEASE_PATH_INVALID');
  return saved;
}

// External effects are injected so failure and rollback behavior can be tested.
export async function releaseTransaction({prepare,verifyCandidate,productionCandidate,switchUpstream,verifyLive,restoreUpstream,stopCandidate,restoreCandidateState=async()=>{},restoreBootState=async()=>{},commitState,drainPrevious}) {
  let switched=false,committed=false;
  try {
    await prepare();
    await verifyCandidate();
    await productionCandidate();
    switched=true; // Restoration is required even when a partial switch throws.
    await switchUpstream();
    await verifyLive();
    await commitState();committed=true;
    try {await drainPrevious();}
    catch {return {deployed:true,drainFailed:true};}
    return {deployed:true,drainFailed:false};
  } catch(error) {
    if(!committed) {
      // If routing restoration fails, keep the candidate process alive: Nginx
      // may still be serving it. The operator must reconcile routing first.
      if(switched)await restoreUpstream();
      const cleanup=[];
      for(const operation of [stopCandidate,restoreCandidateState,restoreBootState]) {
        try {await operation();}catch(failure){cleanup.push(failure);}
      }
      if(cleanup.length)throw new AggregateError([error,...cleanup],'Deployment aborted; recovery needs operator review');
    }
    throw error;
  }
}
