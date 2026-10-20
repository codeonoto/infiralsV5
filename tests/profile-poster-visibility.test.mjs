import test from 'node:test';
import assert from 'node:assert/strict';
import {posterLayerHasContent} from '../src/components/account/profile-design/profile-poster-visibility.ts';
import {defaultPosterLayout} from '../src/lib/member-profile/poster-layout.mjs';
const empty={displayName:'Member',username:'member',bio:'',favourites:[],connections:[],spotify:null,progress:undefined,gameActivities:{available:true,records:[]}};
test('empty cards hide automatically, while real zero values remain visible',()=>{
 for(const id of ['favourites','socials','music','character','connections','stats','activities','levels']) assert.equal(posterLayerHasContent(empty,id),false,id);
 assert.equal(posterLayerHasContent(empty,'identity'),true);
 assert.equal(posterLayerHasContent({...empty,favourites:[{gameId:'test'}]},'favourites'),true);
 assert.equal(posterLayerHasContent({...empty,connections:[{provider:'youtube',count:0}]},'socials'),true);
 assert.equal(posterLayerHasContent({...empty,progress:{level:0,xp:0}},'levels'),true);
 assert.equal(posterLayerHasContent({...empty,gameActivities:{available:false,records:[{gameId:'test'}]}},'activities'),false);
 assert.equal(posterLayerHasContent({...empty,gameActivities:{available:true,records:[{gameId:'test',hours:0}]}},'stats'),true);
});
test('the unset poster uses the owner-approved reference stack and positions with inherited appearance',()=>{
 const layout=defaultPosterLayout();assert.equal(layout.theme,'inherit');assert.equal(layout.gradient,null);
 assert.deepEqual(layout.layers.map(l=>l.id),['music','stats','activities','favourites','levels','character','socials','identity','connections']);
 const layer=id=>layout.layers.find(l=>l.id===id);
 assert.deepEqual([layer('favourites').x,layer('favourites').y,layer('favourites').rotation],[35,226,-3]);
 assert.deepEqual([layer('socials').x,layer('socials').y],[561.9,559.6]);
 assert.deepEqual([layer('identity').x,layer('identity').y],[326.4,861]);assert.ok(layout.layers.every(l=>!l.hidden));
});
