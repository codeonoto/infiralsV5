import test from 'node:test';
import assert from 'node:assert/strict';
import {levelProgress,levelRequirement,levelThreshold,progressExtras} from '../src/lib/member-profile/progress.mjs';

test('piecewise levels preserve exact boundaries and lifetime XP',()=>{
 for(const [xp,level,remaining] of [[0,0,500],[250,0,250],[499,0,1],[500,1,500],[2499,4,1],[2500,5,1000],[3499,5,1],[3500,6,1000],[7499,9,1],[7500,10,2000],[9499,10,1],[9500,11,2000],[27500,20,2000]]) {
  const result=levelProgress(xp);
  assert.equal(result.xp,xp);assert.equal(result.level,level);assert.equal(result.remaining,remaining);
  assert.ok(result.fill>=0&&result.fill<100);
 }
 assert.equal(levelProgress(250).fill,50);
 assert.equal(levelRequirement(4),500);assert.equal(levelRequirement(5),1000);
 assert.equal(levelRequirement(9),1000);assert.equal(levelRequirement(10),2000);
 assert.equal(levelProgress(-100).xp,0);assert.equal(levelProgress(Infinity).xp,0);
});

test('pending missions exclude previously rewarded actions and cap favourite slots',()=>{
 const rows=[{reward_key:'profile:firstName',category:'profile',xp:100,created_at:'2026-10-18T01:00:00Z'},{reward_key:'favourite:1',category:'favourites',xp:50,created_at:'2026-10-18T02:00:00Z'},{reward_key:'daily:2026-10-18',category:'daily',xp:50,created_at:'2026-10-18T03:00:00Z'}];
 const extra=progressExtras(rows,'2026-10-18');
 assert.ok(!extra.missions.some(m=>m.id==='profile:firstName'));
 assert.equal(extra.missions.find(m=>m.id==='favourites').xp,250);
 assert.equal(extra.missions.find(m=>m.id==='favourites').section,'public-profile:appearance');
 assert.deepEqual(extra.claimDates,['2026-10-18']);
 assert.equal(extra.events[0].title,'Daily claim');
 assert.equal(extra.events[2].title,'First name');
 assert.ok(extra.events.every(e=>Object.keys(e).sort().join(',')==='at,title,xp'));
});
test('frame thresholds follow the same XP curve as levels',()=>{
 for(const level of [0,5,10,20,40,100,320])assert.equal(levelProgress(levelThreshold(level)).level,level);
});
