import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdtemp,readFile,writeFile,mkdir,symlink,link,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {DiskProfileStorage} from '../src/lib/member-profile/disk-storage.mjs';
import {Media} from '../src/lib/member-profile/media.mjs';
import {AccountDeletionService} from '../src/lib/accounts/account-deletion.mjs';

const owner='00000000-0000-4000-8000-000000000001',peer='00000000-0000-4000-8000-000000000002';
const image='00000000-0000-4000-8000-000000000003.webp',key=owner+'/'+image;
const bytes=Buffer.from('RIFF0000WEBPsynthetic-test-fixture');
const options={contentType:'image/webp',upsert:false};
async function fixture(run) {
  const folder=await mkdtemp(path.join(os.tmpdir(),'infirals-disk-'));
  try {await run(new DiskProfileStorage(path.join(folder,'private'),{minimumFreeBytes:0}),folder);}
  finally {await rm(folder,{recursive:true,force:true});}
}

test('disk storage round-trips private files, refuses overwrite and enforces capacity',()=>fixture(async(storage)=>{
  assert.equal((await storage.upload(key,bytes,options)).error,null);
  assert.ok((await storage.upload(key,Buffer.from('RIFF0000WEBPother'),options)).error);
  assert.deepEqual(Buffer.from(await (await storage.download(key)).data.arrayBuffer()),bytes);
  assert.deepEqual((await storage.list(owner)).data,[{name:image}]);
  const full=new DiskProfileStorage(storage.root,{minimumFreeBytes:Number.MAX_SAFE_INTEGER});
  assert.ok((await full.upload(peer+'/'+image,bytes,options)).error);
  assert.equal((await storage.remove([key])).error,null);
  assert.equal((await storage.remove([key])).error,null);
  assert.ok((await storage.download(key)).error);
}));

test('disk storage rejects path escapes, symlink directories, hard links and malformed manifests',()=>fixture(async(storage,folder)=>{
  for(const invalid of ['../escape.webp',owner+'/../'+image,owner+'//'+image,'/'+key,key+'?x',owner+'/nested/'+image]) {
    assert.ok((await storage.upload(invalid,bytes,options)).error);
    assert.ok((await storage.download(invalid)).error);
    assert.ok((await storage.remove([invalid])).error);
  }
  assert.ok((await storage.upload(key,bytes,{...options,upsert:true})).error);
  assert.ok((await storage.upload(key,Buffer.from('not an image'),options)).error);
  assert.ok((await storage.list('../')).error);
  await mkdir(storage.root,{recursive:true});
  const outside=path.join(folder,'outside');await mkdir(outside);
  await symlink(outside,path.join(storage.root,owner),process.platform==='win32'?'junction':'dir');
  assert.ok((await storage.upload(key,bytes,options)).error);
  assert.ok((await storage.remove([key])).error);
  await writeFile(path.join(outside,image),bytes);
  assert.ok((await storage.download(key)).error);
  assert.deepEqual(await readFile(path.join(outside,image)),bytes);
  await mkdir(path.join(storage.root,peer));
  await link(path.join(outside,image),path.join(storage.root,peer,image));
  assert.ok((await storage.download(peer+'/'+image)).error);
  assert.ok((await storage.remove([peer+'/'+image])).error);
  await writeFile(path.join(storage.root,peer,'unexpected.txt'),'unexpected');
  assert.ok((await storage.list(peer)).error);
}));

test('media authorization still runs before disk access and responses stay private',()=>fixture(async(storage)=>{
  assert.equal((await storage.upload(key,bytes,options)).error,null);
  let allowed=false,reads=0;
  const guarded={download:async value=>{reads++;return storage.download(value);}};
  const repository={call:async(subject,role,operation)=>{assert.equal(operation,'authorize_media');return allowed&&subject===owner?key:null;}};
  const media=new Media(repository,guarded,null,true),id=image.slice(0,-5);
  await assert.rejects(media.deliver(peer,id),error=>error.code==='UNAVAILABLE');
  assert.equal(reads,0);
  allowed=true;
  const response=await media.deliver(owner,id);
  assert.equal(response.headers.get('cache-control'),'private, no-store');
  assert.deepEqual(Buffer.from(await response.arrayBuffer()),bytes);
  allowed=false;
  await assert.rejects(media.deliver(owner,id));
  assert.equal(reads,1);
}));

test('account deletion uses Oracle media storage and preserves peer objects',()=>fixture(async(storage)=>{
  await storage.upload(key,bytes,options);await storage.upload(peer+'/'+image,bytes,options);
  let deleted=false;
  const repository={transaction:async()=>[{owner_id:owner,lease_token:'lease'}],lifecycleLock:async(_subject,fn)=>fn()};
  const admin={auth:{admin:{deleteUser:async subject=>{assert.equal(subject,owner);deleted=true;return {error:null};}}},storage:{from:()=>{throw Error('MUST_NOT_USE_SUPABASE_STORAGE');}}};
  const service=new AccountDeletionService(repository,admin,null,storage);
  service.call=async()=>[key];
  assert.deepEqual(await service.run(owner),{deleted:1,retry:0});
  assert.equal(deleted,true);
  assert.ok((await storage.download(key)).error);
  assert.equal((await storage.download(peer+'/'+image)).error,null);
}));
