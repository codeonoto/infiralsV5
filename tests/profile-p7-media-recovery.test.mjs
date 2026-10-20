import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
import {writeMediaArchive,readMediaArchive} from '../scripts/lib/profile-p7-media-recovery.mjs';

test('Recovery archive rejects unsafe keys, oversized manifests and incomplete archives',async()=>{
  const key=randomBytes(32),folder=await fs.mkdtemp(path.join(os.tmpdir(),'p7-archive-boundary-'));
  try {
    await assert.rejects(writeMediaArchive(folder,[{storageKey:'../escape.webp',bytes:Buffer.from('synthetic')}],key),/ENTRY_INVALID/);
    await assert.rejects(writeMediaArchive(folder,Array(5001).fill({}),key),/ENTRY_LIMIT/);
    await assert.rejects(writeMediaArchive(folder,[],Buffer.alloc(16)),/KEY_REQUIRED/);
    await assert.rejects(writeMediaArchive(folder,[{storageKey:'00000000-0000-4000-8000-000000000001/00000000-0000-4000-8000-000000000002.webp',bytes:Buffer.from('synthetic'),metadata:'x'.repeat(4*1024*1024)}],key),/MANIFEST_LIMIT/);
    assert.equal(await fs.stat(path.join(folder,'manifest.p7media')).then(()=>true,()=>false),false);
    await assert.rejects(async()=>{for await(const entry of readMediaArchive(folder,key))entry.bytes.fill(0);});
  }finally{key.fill(0);}
});
