import test from 'node:test';
import assert from 'node:assert/strict';
import {projectBgmiPastDay} from '../src/lib/esports/bgmi-feed.ts';
test('historical day never borrows current standings and uses its recorded snapshot',()=>{
 const current={teams:[{id:'latest',points:200}],standingsAfter:12,standingsDay:2,standingsDate:'2026-10-02',verifiedOn:'2026-10-02'};
 const day={id:'day-1',day:1,date:'2026-10-01',matches:[],broadcasts:[],sources:[]};
 assert.deepEqual(projectBgmiPastDay(current,day).teams,[]);
 const teams=[{id:'day-one',points:40}];const snapshot=projectBgmiPastDay(current,{...day,standings:{teams,after:6}});
 assert.deepEqual(snapshot.teams,teams);assert.equal(snapshot.standingsAfter,6);assert.equal(snapshot.standingsDay,1);assert.equal(snapshot.standingsDate,day.date);assert.equal(snapshot.verifiedOn,undefined);assert.equal(current.teams[0].points,200);
});
