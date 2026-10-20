import test from 'node:test';
import assert from 'node:assert/strict';
import {notificationBadgeTone,notificationDisplay} from '../src/components/account/profile-design/profile-notification-model.ts';

const items = Array.from({length:10},(_,i)=>({id:String(i),title:'Activity',at:new Date(Date.UTC(2026,9,15,12,i)).toISOString(),section:'public-profile'}));

test('all unread notifications remain, followed by only the latest three read notifications',()=>{
  const read=['0','2','4','6','8'];
  const result=notificationDisplay(items,read);
  assert.deepEqual(result.unread.map(item=>item.id),['1','3','5','7','9']);
  assert.deepEqual(result.displayed.map(item=>item.id),['1','3','5','7','9','8','6','4']);
  assert.equal(items.length,10);
});
test('mark all read leaves exactly the latest three; marking one preserves all unread',()=>{
  assert.deepEqual(notificationDisplay(items,items.map(item=>item.id)).displayed.map(item=>item.id),['9','8','7']);
  assert.equal(notificationDisplay(items,['9']).unread.length,9);
  assert.equal(notificationDisplay(items,['9']).displayed.length,10);
});
test('undated friend requests and duplicate read IDs remain stable',()=>{
  const requests=items.slice(0,4).map(item=>({...item,at:null,id:'request:'+item.id}));
  assert.equal(notificationDisplay(requests,[]).unread.length,4);
  assert.deepEqual(notificationDisplay(requests,requests.flatMap(item=>[item.id,item.id])).displayed.map(item=>item.id),['request:0','request:1','request:2']);
});
test('badge follows one category and uses yellow only for mixed categories',()=>{
  assert.equal(notificationBadgeTone(items),'system');
  const request={...items[0],id:'request:friend'};
  const mention={...items[0],id:'mention:post'};
  assert.equal(notificationBadgeTone([request]),'requests');
  assert.equal(notificationBadgeTone([mention]),'mentions');
  assert.equal(notificationBadgeTone([request,items[0]]),'mixed');
});
test('an open menu retains its order while read status changes; reopening moves read messages down',()=>{
  const sessionRead=[];
  const initial=notificationDisplay(items,sessionRead).displayed;
  const nextRead=['0'];
  assert.deepEqual(notificationDisplay(items,sessionRead).displayed,initial);
  assert.equal(notificationDisplay(items,nextRead).unread.length,9);
  assert.equal(notificationDisplay(items,nextRead).displayed.at(-1).id,'0');
});
