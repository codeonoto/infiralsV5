import test from 'node:test';
import assert from 'node:assert/strict';
import {libraryStatistics,rankCompletion,playtimeGraphScale,libraryGraphY,metricRingFill} from '../src/lib/member-profile/library-statistics.mjs';
const ranks=[{name:'Unranked'},{name:'Bronze'},{name:'Silver'},{name:'Gold'}];
test('peak rank normalization places the lowest real tier at zero and highest at 100',()=>{
  assert.equal(rankCompletion('Bronze',ranks),0);
  assert.equal(rankCompletion('Silver',ranks),50);
  assert.equal(rankCompletion('Gold',ranks),100);
  assert.equal(rankCompletion('Unranked',ranks),0);
  assert.equal(rankCompletion('',ranks),null);
  assert.equal(rankCompletion('Invented',ranks),null);
  assert.equal(rankCompletion('Unranked',[{name:'Unranked'}]),0);
});
test('total and average hours include both groups and progress combines completion with peak rank',()=>{
  const rows=[{hours:100,completion:80,game:{category:'RPG'}},{hours:300,completion:null,rank:'Gold',game:{category:'FPS'}},{hours:0,completion:null,rank:'Bronze',game:{category:'FPS'}},{hours:null,completion:null,rank:'',game:{category:'FPS'}}];
  const result=libraryStatistics(rows,row=>row.game,()=>ranks);
  assert.equal(result.totalHours,400);assert.equal(result.averageHours,400/3);assert.equal(result.averageCompletion,60);
  assert.equal(result.samples.length,3);
  assert.equal(result.samples.at(-1).completion,0);
});
test('missing stats are omitted and rank-only entries participate without fabricated playtime',()=>{
  const result=libraryStatistics([{hours:null,rank:'Silver',game:{category:'FPS'}},{hours:null,completion:null,game:{category:'RPG'}}],row=>row.game,()=>ranks);
  assert.equal(result.totalHours,null);assert.equal(result.averageHours,null);assert.equal(result.averageCompletion,50);
  assert.deepEqual(libraryStatistics([],()=>null,()=>ranks),{totalHours:null,averageHours:null,averageCompletion:null,samples:[]});
});

test('larger playtime stays higher in the graph while exact totals are preserved',()=>{
  for(const hours of [1000,2000,10000,100000]){
    const scale=playtimeGraphScale([null,0,hours]);
    assert.equal(libraryGraphY(hours,scale),12);
    assert.ok(libraryGraphY(hours,scale)<libraryGraphY(hours/2,scale));
    const stats=libraryStatistics([{hours,completion:100,game:{category:'RPG'}}],row=>row.game,()=>[]);
    assert.equal(stats.totalHours,hours);assert.equal(stats.averageHours,hours);
  }
  assert.equal(playtimeGraphScale([]),1);
  assert.equal(libraryGraphY(-1,1000),47);assert.equal(libraryGraphY(100000,1000),12);
});

test('game points use exact saved hours rather than the running average',()=>{
 const rows=[{hours:100,completion:50,game:{category:'RPG'}},{hours:3700,completion:null,rank:'Gold',game:{category:'FPS'}}];
 const stats=libraryStatistics(rows,row=>row.game,()=>ranks);
 assert.equal(stats.samples[1].hours,3700);assert.equal(stats.samples[1].completion,100);
 assert.equal(stats.totalHours,3800);assert.equal(stats.averageHours,1900);assert.equal(stats.averageCompletion,75);
 rows[1].hours=4200;assert.equal(libraryStatistics(rows,row=>row.game,()=>ranks).samples[1].hours,4200);
});
test('ring thresholds fill at 900 hours and 90 percent independently of the actual label values',()=>{
 assert.equal(metricRingFill(450,'hours'),50);
 for(const hours of [900,999,1000,3700])assert.equal(metricRingFill(hours,'hours'),100);
 assert.equal(metricRingFill(45,'completion'),50);
 for(const completion of [90,99,100])assert.equal(metricRingFill(completion,'completion'),100);
 assert.equal(metricRingFill(null,'hours'),null);assert.equal(metricRingFill(0,'hours'),0);
});
