import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {validateSnapshot,validateCiphertext} from '../scripts/hosting/oracle-supabase-pull.mjs';
const bytes=Buffer.from('INFIRALS-RECOVERY-2\nsynthetic-encrypted-snapshot');
const entry={name:'backup-2026-10-27T090000Z.infbackup',bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
test('only current, bounded, exact snapshot names are accepted',()=>{
 assert.equal(validateSnapshot(entry,Date.parse('2026-10-27T10:00:00Z')),entry);
 for(const mutate of [e=>e.name='../'+e.name,e=>e.name=e.name.replace('backup-','other-'),e=>e.bytes=600*1024*1024,e=>e.sha256='invalid']){const bad={...entry};mutate(bad);assert.throws(()=>validateSnapshot(bad,Date.parse('2026-10-27T10:00:00Z')));}
 for(const now of ['2026-10-27T08:00:00Z','2026-10-27T20:00:01Z'])assert.throws(()=>validateSnapshot(entry,Date.parse(now)),/NOT_CURRENT/);
});
test('transfer requires matching ciphertext marker, exact size and hash',()=>{
 assert.doesNotThrow(()=>validateCiphertext(entry,bytes));
 for(const bad of [bytes.subarray(0,-1),Buffer.concat([bytes,Buffer.from('x')]),Buffer.from(bytes).fill(0,0,1),Buffer.from(bytes).fill(0,bytes.length-1)])assert.throws(()=>validateCiphertext(entry,bad),/TRANSFER_INVALID/);
});
