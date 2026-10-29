import test from 'node:test';
import assert from 'node:assert/strict';
import {appendLog} from '../src/lib/admin/log-buffer.ts';
import {logStreamSlot} from '../src/lib/admin/live-logs.ts';

test('live logs deduplicate snapshot replay and bound the retained buffer',()=>{
  const line={at:'2026-10-28T00:00:00Z',level:6,message:'Ready'};
  const original=[line];assert.equal(appendLog(original,{...line}),original);
  let rows=original;
  for(let index=0;index<300;index++)rows=appendLog(rows,{at:String(index),level:6,message:'Entry '+index});
  assert.equal(rows.length,250);assert.equal(rows[0].message,'Entry 50');assert.equal(rows.at(-1).message,'Entry 299');
  assert.equal(appendLog(rows,{at:'',level:NaN,message:'Invalid'}),rows);
  assert.equal(appendLog(rows,{at:'',level:6,message:'x'.repeat(281)}),rows);
});

test('live source slots cap simultaneous readers and release idempotently',()=>{
  const releases=[];
  try{
    for(const actor of ['test-owner-a','test-owner-b','test-owner-c']){
      for(let index=0;index<2;index++){const release=logStreamSlot(actor);assert.ok(release);releases.push(release);}
      assert.equal(logStreamSlot(actor),null);
    }
    assert.equal(logStreamSlot('test-owner-d'),null);
    releases[0]();releases[0]();
    const next=logStreamSlot('test-owner-d');assert.ok(next);releases.push(next);
    assert.equal(logStreamSlot('test-owner-e'),null);
  }finally{releases.forEach(release=>release());}
});
