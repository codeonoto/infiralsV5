import test from 'node:test';
import assert from 'node:assert/strict';
import {posterSocialConnections} from '../src/components/account/profile-design/profile-poster-socials.ts';
import {posterSocialSize} from '../src/lib/member-profile/poster-layout.mjs';
const accounts=['youtube','instagram','x','linkedin','twitch'].map((provider,i)=>({provider,count:i,label:provider}));
test('poster includes at most four eligible accounts, preserves a real zero and hidden counts, and excludes uncounted connections',()=>{
 assert.equal(posterSocialConnections(accounts).length,4);assert.equal(posterSocialConnections(accounts)[0].count,0);
 const result=posterSocialConnections([{provider:'youtube',subscriberCountHidden:true},{provider:'instagram',count:null},{provider:'github',count:20}]);assert.deepEqual(result,[{provider:'youtube',subscriberCountHidden:true}]);
});
test('social card grows for a second row and does not reserve four slots for one or two accounts',()=>{
 assert.ok(posterSocialSize(1).width<posterSocialSize(2).width);
 assert.equal(posterSocialSize(1).height,posterSocialSize(2).height);
 assert.ok(posterSocialSize(3).height>posterSocialSize(2).height);
 assert.deepEqual(posterSocialSize(3),posterSocialSize(4));
});
