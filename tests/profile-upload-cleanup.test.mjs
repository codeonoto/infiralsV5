import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import sharp from 'sharp';
import {Media} from '../src/lib/member-profile/media.mjs';

for (const kind of ['avatar','character']) {
  test(`${kind} upload reclaims expired staging before reserving capacity`,async()=>{
    const events=[],expired=randomUUID(),assetId=randomUUID();let reclaimed=false;
    const repository={
      uploadLock:async(_owner,_key,run)=>run(),
      uploadReceipt:async(_owner,_key,_hash,result)=>result??{},
      admit:async()=>events.push('admit'),
      cleanupCandidates:async()=>[{id:expired}],
      call:async(_owner,_role,name)=>{events.push(name);if(name==='acknowledge_cleanup')reclaimed=true;},
      asset:async(_owner,id)=>({status:id===expired?'delete_pending':'staged',storage_key:id}),
      reserveUpload:async()=>{assert.equal(reclaimed,true);events.push('reserve');return {assetId};},
    };
    const storage={remove:async keys=>{assert.deepEqual(keys,[expired]);events.push('remove');return {};},upload:async()=>({})};
    const media=new Media(repository,storage,async()=>true);
    const file=await sharp({create:{width:16,height:16,channels:4,background:'#abcdef'}}).png().toBuffer();
    const body=new FormData();body.set('file',new File([file],'photo.png',{type:'image/png'}));
    body.set('kind',kind);body.set('crop','null');body.set('requestKey',randomUUID());
    const result=await media.upload(new Request('http://localhost',{method:'POST',body}),randomUUID());
    assert.equal(result.assetId,assetId);
    assert.deepEqual(events.slice(0,5),['admit','claim_cleanup','remove','acknowledge_cleanup','reserve']);
  });
}

test('a completed upload replay does not clean up or reserve another asset',async()=>{
  const result={assetId:randomUUID(),kind:'character'};
  const media=new Media({uploadLock:async(_owner,_key,run)=>run(),uploadReceipt:async()=>result},{},async()=>true);
  const body=new FormData();body.set('file',new File(['image'],'photo.png',{type:'image/png'}));
  body.set('kind','character');body.set('crop','null');body.set('requestKey',randomUUID());
  assert.equal(await media.upload(new Request('http://localhost',{method:'POST',body}),randomUUID()),result);
});
