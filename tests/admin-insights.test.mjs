import test from 'node:test';
import assert from 'node:assert/strict';
import {creationTrend} from '../src/lib/admin/trends.ts';
import {logLevel} from '../src/lib/admin/log-level.ts';
import {readTrafficPeriod,responseSummary,trafficForPeriod} from '../src/lib/admin/traffic-period.ts';

test('traffic periods distinguish missing coverage, no recorded errors and historical errors',()=>{
  const today={requests:100,statuses:{'5xx':5},partial:true};
  assert.equal(trafficForPeriod(today,'today'),today);
  assert.equal(trafficForPeriod(today,'hour'),undefined);
  assert.equal(responseSummary(today,'week'),null);
  assert.equal(readTrafficPeriod('invalid'),'today');
  const traffic={...today,windows:{hour:{requests:0,statuses:{},partial:true}}};
  assert.deepEqual(responseSummary(traffic,'hour'),{errors:0,rate:null,partial:true});
  assert.deepEqual(responseSummary(traffic,'today'),{errors:5,rate:5,partial:true});
});

test('weekly changes use retained creation dates and ignore invalid or future records',()=>{
  const now=Date.parse('2026-10-28T12:00:00Z');
  const trend=creationTrend(['2026-10-01T00:00:00Z','2026-10-25T00:00:00Z','2026-10-28T10:00:00Z','2026-11-01T00:00:00Z','invalid'],now);
  assert.equal(trend.change,2);assert.equal(trend.percent,200);
  assert.equal(trend.points.length,8);assert.equal(trend.points[0].value,1);assert.equal(trend.points.at(-1).value,3);
  assert.equal(creationTrend(['2026-10-25'],now).percent,null);
});

test('log severity prioritizes failures over success and recognizes textual container levels',()=>{
  for(const [message,level,expected] of [['Ready',6,'success'],['Failed to become ready',6,'error'],['[WARN] update available',6,'warning'],['Heartbeat received',6,'info'],['Disk notice',3,'error'],['Service started',4,'warning']])assert.equal(logLevel({at:'',message,level}),expected);
});
