import test from 'node:test';
import assert from 'node:assert/strict';
import {radarLayout} from '../src/lib/member-profile/radar-layout.mjs';

test('sparse and crowded radars keep every label inside the chart with readable vertical gaps',()=>{
  for(const count of [6,7,20,29,40]) {
    const {height,labels}=radarLayout(count);
    assert.equal(labels.length,count);
    for(const right of [false,true]) {
      const side=labels.filter(label=>label.right===right).sort((a,b)=>a.y-b.y);
      side.forEach((label,index)=>{
        assert.ok(label.y>=20&&label.y<=height-20);
        if(index)assert.ok(label.y-side[index-1].y>=16.9);
      });
    }
  }
});
