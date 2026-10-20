import test from 'node:test';
import assert from 'node:assert/strict';
import {manualCountInput,mergeManualCounts} from '../src/lib/member-profile/manual-statistics.mjs';
import {withConnectionStatistics} from '../src/lib/member-profile/connection-statistics.mjs';
const identity={provider:'kick',label:'example',url:'https://kick.com/example'};
test('manual counts validate provider, identity and bounded whole numbers',()=>{
 for(const count of [0,1,1_000_000_000_000,null])assert.equal(manualCountInput({...identity,count}).count,count);
 for(const count of [-1,1.2,NaN,Infinity,'12',1_000_000_000_001])assert.throws(()=>manualCountInput({...identity,count}));
 assert.throws(()=>manualCountInput({...identity,provider:'discord',count:3}));
 assert.throws(()=>manualCountInput({...identity,url:'https://evil.test/example',count:3}));
});
test('manual count is bound to the current public account and never grants verification',async()=>{
 const result=await withConnectionStatistics(mergeManualCounts({connections:[identity]},[{...identity,count:0}]));
 assert.equal(result.connections[0].count,0);assert.equal(result.connections[0].countSource,'manual');assert.equal(result.connections[0].verified,undefined);
 const different=mergeManualCounts({connections:[{...identity,label:'changed'}]},[{...identity,count:99}]);
 assert.equal(different.connections[0].manualCount,undefined);
});
test('synced counts and hidden subscribers take priority over manual counts',async()=>{
 const synced=await withConnectionStatistics({connections:[{...identity,count:42,manualCount:90}]});
 assert.equal(synced.connections[0].count,42);assert.equal(synced.connections[0].countSource,undefined);
 const hidden=await withConnectionStatistics({connections:[{...identity,subscriberCountHidden:true,manualCount:90}]});
 assert.equal(hidden.connections[0].count,undefined);
});
