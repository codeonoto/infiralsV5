import test from 'node:test';
import assert from 'node:assert/strict';
import {posterConnections} from '../src/components/account/profile-design/profile-poster-connections.ts';
import {defaultPosterLayout,parsePosterLayout,posterConnectionsSize} from '../src/lib/member-profile/poster-layout.mjs';
test('poster Connections matches the visitor section, includes gaming and uncounted accounts, and avoids counted social duplicates',()=>{
 const rows=[{provider:'github'},{provider:'steam',count:120},{provider:'discord'},{provider:'instagram',count:0},{provider:'youtube',subscriberCountHidden:true},{provider:'website'},{provider:'github'}];
 assert.deepEqual(posterConnections(rows).map(l=>l.provider),['github','steam','discord','website']);
 assert.equal(posterConnections([]).length,0);assert.ok(posterConnectionsSize(1).height<posterConnectionsSize(4).height);
});
test('v4 layouts gain the Connections layer without changing any previous settings or positions',()=>{
 const previous={...defaultPosterLayout(),version:4};previous.layers=previous.layers.filter(l=>l.id!=='connections');previous.layers.reverse();previous.layers[0].x=398.5;previous.layers[0].hidden=true;previous.theme='dark';previous.gradient={start:'#123456',end:'#abcdef'};
 const saved=structuredClone(previous),upgraded=parsePosterLayout(previous);assert.deepEqual(upgraded.layers.slice(0,8),saved.layers);assert.deepEqual(previous,saved);assert.equal(upgraded.layers.at(-1).id,'connections');assert.equal(upgraded.layers.at(-1).hidden,false);assert.equal(upgraded.theme,'dark');assert.deepEqual(upgraded.gradient,saved.gradient);
 upgraded.layers.at(-1).rotation=12;upgraded.layers.at(-1).hidden=true;assert.deepEqual(parsePosterLayout(upgraded),upgraded);
 const malformed=structuredClone(previous);malformed.layers[0].id='connections';assert.throws(()=>parsePosterLayout(malformed));
});
