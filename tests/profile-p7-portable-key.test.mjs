import assert from 'node:assert/strict';
import test from 'node:test';
import {randomBytes,createCipheriv,createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createKeyEnvelope,recoverBundleKey} from '../scripts/lib/profile-p7-portable-key.mjs';
import {verifyEncryptedPack} from '../scripts/profile-p7-verify-portable-pack.mjs';

test('Independent recovery key opens matching envelope only; no raw master key or unwrapped archive key stored',async()=>{
  const master=randomBytes(32),archiveKey=randomBytes(32),sha='a'.repeat(64),name='synthetic-backup.p7bak';
  try {
    const envelope=await createKeyEnvelope([{name,bundle:{version:1,target:'uvyolagblkpfmagfxskg',archiveSha256:sha,wrappedKey:'SYNTHETIC'}}],master,async()=>Buffer.from(archiveKey));
    const json=JSON.stringify(envelope);assert.ok(!json.includes(master.toString('hex')));assert.ok(!json.includes(archiveKey.toString('base64')));
    const recovered=recoverBundleKey(envelope,master,name,sha);assert.deepEqual(recovered,archiveKey);recovered.fill(0);
    assert.throws(()=>recoverBundleKey(envelope,randomBytes(32),name,sha),/RECOVERY_KEY_MISMATCH/);
    assert.throws(()=>recoverBundleKey(envelope,master,name,'b'.repeat(64)),/BUNDLE_NOT_IN_ENVELOPE/);
    const corrupt={...envelope};const bytes=Buffer.from(corrupt.ciphertext,'base64');bytes[0]^=1;corrupt.ciphertext=bytes.toString('base64');assert.throws(()=>recoverBundleKey(corrupt,master,name,sha));
  }finally{master.fill(0);archiveKey.fill(0);}
});

test('Complete archive list is authenticated; missing metadata or files cannot silently verify a partial pack',async()=>{
  const master=randomBytes(32),archiveKey=randomBytes(32),folder=await fs.mkdtemp(path.join(os.tmpdir(),'infirals-p7-pack-list-'));
  try{
    const bundles=[];
    for(const name of ['synthetic-a.p7bak','synthetic-b.p7bak']){const plain=Buffer.from(name),iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',archiveKey,iv);const bundle={version:1,target:'uvyolagblkpfmagfxskg',archiveSha256:createHash('sha256').update(plain).digest('hex'),wrappedKey:'SYNTHETIC',iv:iv.toString('base64'),tag:'',ciphertext:Buffer.concat([cipher.update(plain),cipher.final()]).toString('base64')};bundle.tag=cipher.getAuthTag().toString('base64');bundles.push({name,bundle});await fs.writeFile(path.join(folder,name),JSON.stringify(bundle));}
    const envelope=await createKeyEnvelope(bundles,master,async()=>Buffer.from(archiveKey)),file=path.join(folder,'portable-recovery-envelope.p7keys');await fs.writeFile(file,JSON.stringify(envelope));assert.equal((await verifyEncryptedPack(folder,master)).verifiedArchives,2);
    await fs.writeFile(file,JSON.stringify({...envelope,archives:envelope.archives.slice(0,1)}));await assert.rejects(verifyEncryptedPack(folder,master),/ARCHIVE_LIST_MISMATCH/);
    const legacy={...envelope};delete legacy.archives;await fs.writeFile(file,JSON.stringify(legacy));assert.equal((await verifyEncryptedPack(folder,master)).verifiedArchives,2);
    const incomplete=path.join(folder,'incomplete');await fs.mkdir(incomplete);await fs.copyFile(file,path.join(incomplete,'portable-recovery-envelope.p7keys'));await fs.copyFile(path.join(folder,'synthetic-a.p7bak'),path.join(incomplete,'synthetic-a.p7bak'));await assert.rejects(verifyEncryptedPack(incomplete,master));
  }finally{master.fill(0);archiveKey.fill(0);}
});
