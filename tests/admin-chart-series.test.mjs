import test from 'node:test';
import assert from 'node:assert/strict';
import {chartSegments} from '../src/lib/admin/chart-series.ts';

test('missing or invalid readings break the line instead of showing a fabricated zero or joined history',()=>{
  const row=(minute,value)=>({at:`2026-10-28T00:0${minute}:00Z`,value});
  const result=chartSegments([row(0,40),row(1,42),row(2,null),row(3,NaN),row(4,44),{at:'invalid',value:45},row(6,46)]);
  assert.deepEqual(result.segments.map(p=>p.map(n=>n.value)),[[40,42],[44],[46]]);
  assert.equal(result.count,4);
  assert.equal(result.segments[0][0].x,12);
  assert.equal(result.segments.at(-1)[0].x,598);
});

test('chart geometry remains bounded with outliers and an invalid upper limit',()=>{
  const result=chartSegments([{at:'2026-10-28T00:00:00Z',value:-2},{at:'2026-10-28T00:01:00Z',value:180}],Infinity);
  assert.equal(result.maximum,100);
  assert.deepEqual(result.segments[0].map(p=>p.y),[142,17]);
  assert.equal(result.segments[0][1].value,180);
});
