import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultPosterLayout,parsePosterLayout} from '../src/lib/member-profile/poster-layout.mjs';

test('optional layer sizes round-trip and legacy layouts keep their original size',()=>{
 const original=defaultPosterLayout();assert.deepEqual(parsePosterLayout(original),original);
 for(const scale of [.6,1,1.25,1.4]){
  const layout=structuredClone(original);layout.layers[0].scale=scale;
  assert.deepEqual(parsePosterLayout(layout),layout);
  assert.equal(parsePosterLayout(layout).layers[1].scale,undefined);
 }
 const rounded=structuredClone(original);rounded.layers[0].scale=1.234;
 assert.equal(parsePosterLayout(rounded).layers[0].scale,1.23);
 for(const scale of [.59,1.41,null,'1',Infinity,NaN]){
  const bad=structuredClone(original);bad.layers[0].scale=scale;assert.throws(()=>parsePosterLayout(bad));
 }
 const previous={...original,version:4,layers:original.layers.filter(l=>l.id!=='connections')};previous.layers[0].scale=1;
 assert.throws(()=>parsePosterLayout(previous));
});
