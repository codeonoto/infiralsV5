import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {spawn,spawnSync} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {runInNewContext} from 'node:vm';
import {publicBuildConfig,buildCommandPlan,productionNextConfig,archiveExtractArgs,archivePipeline,validateConfig,validateGitEntries,validateSavedRelease,assertTrustedParents,upstreamText,releaseTransaction,minecraftBuildLifecycle} from '../scripts/hosting/oracle-deploy-lib.mjs';
const sha='a'.repeat(40);
const files=['package-lock.json','next.config.ts','tests/profile-disk-storage.test.mjs'];
const entries=files.map(filename=>'100644 blob '+sha+'\t'+filename+'\0').join('');
const target={repository:'git@github.com:codeonoto/infiralsV5.git',branch:'codex/oracle-production',origin:'https://infirals.in',root:'/srv/infirals',buildRoot:'/srv/infirals-build',slots:{blue:3100,green:3101}};
const gnuTar=process.env.INFIRALS_TEST_GNU_TAR??(process.platform==='win32'?null:'tar');

test('Minecraft resumes after a failed build and an intentionally stopped server stays stopped',()=>{
  for(const initiallyActive of [true,false]) {
    let active=initiallyActive,marker=false;
    const events=[];
    const lifecycle=minecraftBuildLifecycle({isActive:()=>active,markResume:()=>{marker=true;events.push('marker');},stop:()=>{active=false;events.push('stop');},start:()=>{active=true;events.push('start');},hasResumeMarker:()=>marker,removeResumeMarker:()=>{marker=false;events.push('remove');}});
    assert.throws(()=>{try{lifecycle.pause();assert.equal(active,false);throw Error('BUILD_FAILED_FIXTURE');}finally{lifecycle.resume();}},/BUILD_FAILED_FIXTURE/);
    assert.equal(active,initiallyActive);assert.equal(marker,false);
    assert.deepEqual(events,initiallyActive?['marker','stop','start','remove']:[]);
  }
});

test('a failed Minecraft start preserves the marker for systemd recovery',()=>{
  let marker=true,fail=true;
  const lifecycle=minecraftBuildLifecycle({isActive:()=>false,markResume:()=>{},stop:()=>{},start:()=>{if(fail)throw Error('START_FAILED_FIXTURE');},hasResumeMarker:()=>marker,removeResumeMarker:()=>{marker=false;}});
  assert.throws(()=>lifecycle.resume(),/START_FAILED_FIXTURE/);assert.equal(marker,true);
  fail=false;lifecycle.resume();assert.equal(marker,false);
});

test('only the named public advertising configuration can join public build flags',()=>{
  const input={NEXT_PUBLIC_SUPABASE_URL:'https://example.invalid',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'public-test-key',ADSENSE_PUBLISHER_ID:'ca-pub-7722122582852042',ADSENSE_ARTICLE_SLOT:'1234567890',ADSENSE_SERVING_ENABLED:'false',ADSENSE_CONSENT_READY:'true'};
  const result=publicBuildConfig(input,sha);
  for(const [name,value] of Object.entries(input))assert.equal(result[name],value);
  for(const name of ['ADSENSE_PRIVATE_KEY','ARTICLE_DATABASE_URL','SUPABASE_SERVICE_ROLE_KEY'])assert.throws(()=>publicBuildConfig({...input,[name]:'private-fixture'},sha),/BUILD_CONFIG_CONTAINS_PRIVATE_NAME/);
});

test('actual Git archive is fully consumed by GNU tar and extracted byte-for-byte',{skip:!gnuTar},async()=>{
  const directory=mkdtempSync(path.join(os.tmpdir(),'infirals-git-archive-'));
  const run=(args)=>{const result=spawnSync('git',args,{cwd:directory,encoding:'utf8'});assert.equal(result.status,0,result.stderr||result.error?.message);return result.stdout;};
  try {
    run(['init','--quiet']);run(['config','core.autocrlf','false']);mkdirSync(path.join(directory,'nested'));
    const payload=Buffer.alloc(3*1024*1024,61);
    writeFileSync(path.join(directory,'nested/payload.bin'),payload);
    writeFileSync(path.join(directory,'README.txt'),'Synthetic archive fixture\n');
    run(['add','.']);run(['-c','user.name=Archive fixture','-c','user.email=fixture@example.invalid','commit','--quiet','-m','fixture']);
    const commit=run(['rev-parse','HEAD']).trim(),destination=path.join(directory,'extracted');mkdirSync(destination);
    const producer=spawn('git',['-C',directory,'archive','--format=tar',commit],{stdio:['ignore','pipe','inherit']});
    const consumer=spawn(gnuTar,archiveExtractArgs(destination),{stdio:['pipe','inherit','inherit']});
    await archivePipeline(producer,consumer);
    assert.deepEqual(readFileSync(path.join(destination,'nested/payload.bin')),payload);
    assert.equal(readFileSync(path.join(destination,'README.txt'),'utf8'),'Synthetic archive fixture\n');
    // Delayed trailing zero padding reproduces the real pipe-close race reliably.
    // The producer exits successfully either way; only full stdin consumption
    // distinguishes a valid extraction from the old prematurely closed pipe.
    const archiveFile=path.join(directory,'fixture.tar');run(['archive','--format=tar','--output='+archiveFile,commit]);
    for(const readToEof of [false,true]) {
      const paddedDestination=path.join(directory,readToEof?'with-eof':'without-eof');mkdirSync(paddedDestination);
      const paddedProducer=spawn(process.execPath,['-e',"const fs=require('fs');process.stdout.on('error',()=>process.exit(0));process.stdout.write(fs.readFileSync(process.argv[1]),()=>setTimeout(()=>process.stdout.end(Buffer.alloc(128*1024)),50));",archiveFile],{stdio:['ignore','pipe','ignore']});
      const args=archiveExtractArgs(paddedDestination).filter(value=>readToEof||value!=='--ignore-zeros');
      const paddedConsumer=spawn(gnuTar,args,{stdio:['pipe','ignore','ignore']});
      try {
        if(readToEof) {await archivePipeline(paddedProducer,paddedConsumer);assert.deepEqual(readFileSync(path.join(paddedDestination,'nested/payload.bin')),payload);}
        else await assert.rejects(archivePipeline(paddedProducer,paddedConsumer),error=>['EPIPE','ERR_STREAM_PREMATURE_CLOSE'].includes(error.code));
      } finally {paddedProducer.kill();paddedConsumer.kill();}
    }
  } finally {
    assert.equal(path.dirname(path.resolve(directory)),path.resolve(os.tmpdir()));
    assert.ok(path.basename(directory).startsWith('infirals-git-archive-'));
    rmSync(directory,{recursive:true,force:true});
  }
});
test('archive pipeline still rejects early pipe closure and a nonzero producer exit',async()=>{
  for(const failure of ['early-close','producer-exit']) {
    const producer=spawn(process.execPath,['-e',failure==='early-close'?"process.stdout.on('error',()=>process.exit(0));process.stdout.write(Buffer.alloc(2*1024*1024));":"process.stdout.end('fixture',()=>process.exit(7));"],{stdio:['ignore','pipe','ignore']});
    const consumer=spawn(process.execPath,['-e',failure==='early-close'?"process.stdin.once('data',()=>process.exit(0));":"process.stdin.resume();"],{stdio:['pipe','ignore','ignore']});
    try {await assert.rejects(archivePipeline(producer,consumer));}
    finally {producer.kill();consumer.kill();}
  }
});
test('deploy target is confined to the reviewed production branch and fixed local slots',()=>{
  assert.equal(validateConfig(target),target);
  for(const changes of [{branch:'main'},{repository:'git@github.com:attacker/repo.git'},{root:'/'},{slots:{blue:22,green:443}}])assert.throws(()=>validateConfig({...target,...changes}));
  assert.throws(()=>upstreamText(22,sha));assert.throws(()=>upstreamText(3100,'bad; arbitrary nginx;'));
});
test('archives cannot import private/generated paths, symlinks or submodules',()=>{
  assert.deepEqual(validateGitEntries(entries),files);
  for(const filename of ['../outside','src/../../outside','.env.local','config/private.key','output/media.enc','node_modules/a.js','src\\outside'])assert.throws(()=>validateGitEntries(entries+'100644 blob '+sha+'\t'+filename+'\0'));
  for(const mode of ['120000 blob','160000 commit'])assert.throws(()=>validateGitEntries(entries+mode+' '+sha+'\tpublic/escape\0'));
  assert.throws(()=>validateGitEntries(''));
});
test('build process receives public configuration without runtime credentials',()=>{
  const config={NEXT_PUBLIC_SUPABASE_URL:'https://example.supabase.co',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'synthetic-public-key'};
  assert.equal(publicBuildConfig(config,sha).DEPLOYMENT_VERSION,sha);
  assert.equal(publicBuildConfig(config,sha).NEXT_PUBLIC_HOSTING_PLATFORM,'oracle');
  assert.throws(()=>publicBuildConfig({...config,SUPABASE_SECRET_KEY:'synthetic-private-key'},sha));
  assert.throws(()=>publicBuildConfig(config,'not-a-sha'));
});
test('different commit configurations return distinct build IDs and manifest paths without changing other settings',async()=>{
  const source='const config: NextConfig = { output: "standalone", poweredByHeader: false, async redirects() { return [{source: "/old", destination: "/new", permanent: true}]; } }; config;';
  const configurations=[sha,'b'.repeat(40)].map(commit=>runInNewContext(productionNextConfig(source,commit).replace('const config: NextConfig = {','const config = {'),{}));
  const buildIds=await Promise.all(configurations.map(config=>config.generateBuildId()));
  assert.deepEqual(buildIds,[sha,'b'.repeat(40)]);
  assert.deepEqual(configurations.map(config=>config.deploymentId),buildIds);
  assert.notEqual(path.posix.join('_next/static',buildIds[0],'_buildManifest.js'),path.posix.join('_next/static',buildIds[1],'_buildManifest.js'));
  for(const config of configurations) {assert.equal(config.output,'standalone');assert.equal(config.poweredByHeader,false);assert.equal((await config.redirects())[0].destination,'/new');}
  for(const property of ['deploymentId: "custom",','generateBuildId: async () => "custom",'])assert.throws(()=>productionNextConfig(source.replace('output:',property+' output:'),sha),/BUILD_ID_CONFIG_CONFLICT/);
  assert.throws(()=>productionNextConfig(source,'bad; arbitrary source'),/COMMIT_INVALID/);
});
test('the production build install actually retains a locked developer tool, without network or lifecycle scripts',()=>{
  const directory=mkdtempSync(path.join(os.tmpdir(),'infirals-build-install-'));
  try {
    mkdirSync(path.join(directory,'dev-tool'));
    writeFileSync(path.join(directory,'dev-tool/package.json'),JSON.stringify({name:'oracle-build-dev-tool',version:'1.0.0'}));
    const npmConfig=path.join(directory,'empty-npmrc'),npmGlobalConfig=path.join(directory,'empty-global-npmrc');writeFileSync(npmConfig,'');writeFileSync(npmGlobalConfig,'');
    const config=publicBuildConfig({NEXT_PUBLIC_SUPABASE_URL:'https://example.supabase.co',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'synthetic-public-key'},sha);
    assert.equal(config.NODE_ENV,'production');
    const runner=process.platform==='win32'?[process.execPath,[path.join(path.dirname(process.execPath),'node_modules/npm/bin/npm-cli.js')]]:['npm',[]];
    const command=buildCommandPlan(process.execPath)[0];
    const env={PATH:process.env.PATH,HOME:directory,USERPROFILE:directory,SystemRoot:process.env.SystemRoot,TEMP:directory,TMP:directory,...config,npm_config_cache:path.join(directory,'cache'),npm_config_userconfig:npmConfig,npm_config_globalconfig:npmGlobalConfig};
    const pack=spawnSync(runner[0],[...runner[1],'pack','./dev-tool','--offline','--ignore-scripts','--no-audit','--no-fund'],{cwd:directory,env,encoding:'utf8',timeout:30000});
    assert.equal(pack.status,0,pack.stderr||pack.error?.message);
    const dependency='file:oracle-build-dev-tool-1.0.0.tgz';
    writeFileSync(path.join(directory,'package.json'),JSON.stringify({name:'oracle-build-fixture',version:'1.0.0',private:true,devDependencies:{'oracle-build-dev-tool':dependency}}));
    writeFileSync(path.join(directory,'package-lock.json'),JSON.stringify({name:'oracle-build-fixture',version:'1.0.0',lockfileVersion:3,requires:true,packages:{'':{name:'oracle-build-fixture',version:'1.0.0',devDependencies:{'oracle-build-dev-tool':dependency}},'node_modules/oracle-build-dev-tool':{version:'1.0.0',resolved:dependency,dev:true}}}));
    const result=spawnSync(runner[0],[...runner[1],...command[1],'--offline','--ignore-scripts'],{cwd:directory,env,encoding:'utf8',timeout:30000});
    assert.equal(result.status,0,result.stderr||result.error?.message);
    assert.equal(JSON.parse(readFileSync(path.join(directory,'node_modules/oracle-build-dev-tool/package.json'),'utf8')).name,'oracle-build-dev-tool');
  } finally {
    assert.equal(path.dirname(path.resolve(directory)),path.resolve(os.tmpdir()));
    assert.ok(path.basename(directory).startsWith('infirals-build-install-'));
    rmSync(directory,{recursive:true,force:true});
  }
});
test('trusted parent checks reject build-owned, writable, symlinked and redirected ancestors',()=>{
  const directory='/srv/infirals-build/releases';
  const safe={uid:0,mode:0o40750,isDirectory:()=>true,isSymbolicLink:()=>false};
  const inspected=[];
  const options={stat:filename=>{inspected.push(filename);return safe;},realpath:filename=>filename};
  assertTrustedParents(directory,options);
  assert.deepEqual(inspected,['/','/srv','/srv/infirals-build',directory]);
  for(const unsafe of [{uid:1001},{mode:0o40770},{mode:0o40757},{isSymbolicLink:()=>true},{isDirectory:()=>false}]) {
    assert.throws(()=>assertTrustedParents(directory,{...options,stat:filename=>filename==='/srv/infirals-build'?{...safe,...unsafe}:safe}),/TRUSTED_PARENT_UNSAFE/);
  }
  assert.throws(()=>assertTrustedParents(directory,{...options,realpath:filename=>filename==='/srv'?'/tmp':filename}),/TRUSTED_PARENT_UNSAFE/);
  assert.throws(()=>assertTrustedParents('/srv/../tmp',options),/TRUSTED_PARENT_PATH_INVALID/);
});
test('rollback requires the saved slot, path, service and release manifest to identify the same release',()=>{
  const saved={sha,release:'/srv/infirals/releases/1793000000-'+sha,port:3101,service:'infirals-slot@green'};
  assert.equal(validateSavedRelease(saved,'green',{sha}),saved);
  for(const changes of [{sha:'b'.repeat(40)},{port:3100},{service:'infirals-slot@blue'},{release:'/srv/infirals/releases/1793000000-'+'b'.repeat(40)}])assert.throws(()=>validateSavedRelease({...saved,...changes},'green',{sha}));
  assert.throws(()=>validateSavedRelease(saved,'green',{sha:'b'.repeat(40)}));
  const legacy={sha:'migration-20261026',release:'/srv/infirals/releases/migration-20261026',port:3100,service:'infirals'};
  assert.equal(validateSavedRelease(legacy,'blue',{sha:legacy.sha}),legacy);
  assert.throws(()=>validateSavedRelease({...legacy,service:'infirals-slot@blue'},'blue',{sha:legacy.sha}));
});
function transaction(failAt) {
  const calls=[];
  const operations=Object.fromEntries(['prepare','verifyCandidate','productionCandidate','switchUpstream','verifyLive','restoreUpstream','stopCandidate','commitState','drainPrevious'].map(name=>[name,async()=>{calls.push(name);if(name===failAt)throw Error(name);} ]));
  return {calls,run:()=>releaseTransaction(operations)};
}
test('failed build or candidate checks never switch production or stop the old release',async()=>{
  for(const stage of ['prepare','verifyCandidate','productionCandidate']) {
    const flow=transaction(stage);await assert.rejects(flow.run(),new RegExp(stage));
    assert.equal(flow.calls.includes('switchUpstream'),false);assert.equal(flow.calls.includes('commitState'),false);assert.equal(flow.calls.includes('drainPrevious'),false);assert.equal(flow.calls.at(-1),'stopCandidate');
  }
});
test('partial upstream switch or failed live health restores routing before stopping the candidate',async()=>{
  for(const stage of ['switchUpstream','verifyLive','commitState']) {
    const flow=transaction(stage);await assert.rejects(flow.run(),new RegExp(stage));
    assert.deepEqual(flow.calls.slice(-2),['restoreUpstream','stopCandidate']);assert.equal(flow.calls.includes('drainPrevious'),false);
  }
});
test('previous slot drains only after the healthy release is committed; drain failure keeps the healthy release',async()=>{
  const success=transaction();assert.deepEqual(await success.run(),{deployed:true,drainFailed:false});
  assert.deepEqual(success.calls.slice(-3),['verifyLive','commitState','drainPrevious']);
  const drain=transaction('drainPrevious');assert.deepEqual(await drain.run(),{deployed:true,drainFailed:true});assert.equal(drain.calls.includes('restoreUpstream'),false);assert.equal(drain.calls.includes('stopCandidate'),false);
});
test('failed candidate cannot overwrite the saved rollback configuration or boot enablement',async()=>{
  for(const failAt of ['prepare','verifyCandidate','productionCandidate','switchUpstream','verifyLive','commitState']) {
    const oldSha='b'.repeat(40),oldSlot={release:'/old-release',sha:oldSha,port:3101,candidate:false};
    const before={slot:structuredClone(oldSlot),boot:{old:true,candidate:false},routing:'old',running:{old:true,candidate:false},saved:{active:'old'}};
    const machine=structuredClone(before),calls=[];
    const step=(name,operation)=>async()=>{calls.push(name);operation?.();if(failAt===name)throw Error(name);};
    await assert.rejects(releaseTransaction({
      prepare:step('prepare',()=>{machine.slot={release:'/failed-release',sha,port:3101,candidate:true};machine.running.candidate=true;}),
      verifyCandidate:step('verifyCandidate'),productionCandidate:step('productionCandidate',()=>{machine.slot.candidate=false;}),
      switchUpstream:step('switchUpstream',()=>{machine.routing='candidate';}),verifyLive:step('verifyLive'),
      // Model failure after enabling the new service but before persisting state.
      commitState:step('commitState',()=>{machine.boot.candidate=true;}),
      restoreUpstream:step('restoreUpstream',()=>{machine.routing=before.routing;}),
      stopCandidate:step('stopCandidate',()=>{machine.running.candidate=false;}),
      restoreCandidateState:step('restoreCandidateState',()=>{machine.slot=structuredClone(before.slot);}),
      restoreBootState:step('restoreBootState',()=>{machine.boot=structuredClone(before.boot);}),
      drainPrevious:step('drainPrevious',()=>{machine.running.old=false;machine.boot.old=false;})
    }),new RegExp(failAt));
    assert.deepEqual(machine,before,failAt);
    assert.deepEqual(calls.slice(-3),['stopCandidate','restoreCandidateState','restoreBootState']);
    assert.equal(calls.includes('drainPrevious'),false);
  }
});
test('all cleanup operations run after a stop failure, but failed routing recovery keeps the live candidate running',async()=>{
  const calls=[];
  await assert.rejects(releaseTransaction({
    prepare:async()=>{throw Error('build');},stopCandidate:async()=>{calls.push('stop');throw Error('stop');},
    restoreCandidateState:async()=>{calls.push('config');},restoreBootState:async()=>{calls.push('boot');}
  }),AggregateError);
  assert.deepEqual(calls,['stop','config','boot']);
  // Force the initial failure at live verification, then fail routing recovery.
  const recovery=[];
  const noop=async()=>{};
  await assert.rejects(releaseTransaction({prepare:noop,verifyCandidate:noop,productionCandidate:noop,switchUpstream:noop,
    verifyLive:async()=>{throw Error('live');},restoreUpstream:async()=>{throw Error('routing');},
    stopCandidate:async()=>{recovery.push('stop');},restoreCandidateState:async()=>{recovery.push('config');},restoreBootState:async()=>{recovery.push('boot');},commitState:noop,drainPrevious:noop
  }),/routing/);
  assert.deepEqual(recovery,[]);
});
