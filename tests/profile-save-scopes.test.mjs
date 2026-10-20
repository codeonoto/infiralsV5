import assert from 'node:assert/strict';
import test from 'node:test';
import {automaticFields,automaticProfileKey,profileSaveCandidate,sameCharacter} from '../src/components/account/profile-design/profile-save-scopes.ts';
import {imageCrop} from '../src/components/account/profile-design/profile-image-crop.ts';

const saved = {identity:{displayName:'Saved',avatar:'/saved-avatar'},character:{id:'saved',src:'/saved-character'},theme:{start:'#ffffff'},socials:{},gaming:{},favorites:['saved-game'],spotify:''};
const draft = {identity:{displayName:'Unsaved',avatar:'/new-avatar'},character:{id:'custom',src:'/staged-character'},theme:{start:'#eeeeee'},socials:{website:{url:'https://example.com'}},gaming:{},favorites:['new-game'],spotify:'music'};

test('updated provider counts do not trigger a profile mutation',()=>{
 const first={...saved,socials:{youtube:{username:'Channel',url:'https://youtube.com/@channel',verified:true,count:70}}};
 const next={...first,socials:{youtube:{...first.socials.youtube,count:71,statisticsUpdatedAt:'2026-10-15T10:00:00Z'}}};
 assert.equal(automaticProfileKey(first),automaticProfileKey(next));
 assert.notEqual(automaticProfileKey(first),automaticProfileKey({...next,socials:{}}));
});

test('Profile Save includes identity/photo and preserves the saved character and automatic fields',()=>{
  assert.deepEqual(profileSaveCandidate(draft,saved,'identity'),{...saved,identity:draft.identity});
});
test('Character Save includes only character, preserving unsaved identity and automatic changes locally',()=>{
  assert.deepEqual(profileSaveCandidate(draft,saved,'character'),{...saved,character:draft.character});
});
test('Automatic Save excludes both unsaved identity/photo and character',()=>{
  assert.deepEqual(profileSaveCandidate(draft,saved,'automatic'),{...saved,...automaticFields(draft)});
  assert.equal('character' in automaticFields(draft),false);
  assert.equal('spotify' in automaticFields(draft),false);
  assert.equal(profileSaveCandidate(draft,saved,'automatic').spotify,saved.spotify);
});

test('Music saves separately and never triggers automatic profile saves',()=>{
  const musicDraft={...saved,spotify:'https://youtu.be/dQw4w9WgXcQ'};
  assert.equal(automaticProfileKey(musicDraft),automaticProfileKey(saved));
  assert.deepEqual(profileSaveCandidate(draft,saved,'music'),{...saved,spotify:draft.spotify});
  assert.equal(profileSaveCandidate(draft,saved,'identity').spotify,saved.spotify);
  assert.equal(profileSaveCandidate(draft,saved,'character').spotify,saved.spotify);
  assert.deepEqual(profileSaveCandidate({...draft,spotify:''},saved,'music'),{...saved,spotify:''});
});

test('Poster layout saves only its layout and stays out of identity, character, music and automatic saves',()=>{
  const baseline={...saved,posterLayout:{version:1,layers:['saved']}},changed={...draft,posterLayout:{version:1,layers:['draft']}};
  assert.deepEqual(profileSaveCandidate(changed,baseline,'poster'),{...baseline,posterLayout:changed.posterLayout});
  assert.equal(automaticProfileKey({...baseline,posterLayout:changed.posterLayout}),automaticProfileKey(baseline));
  for(const scope of ['identity','character','music','automatic'])assert.equal(profileSaveCandidate(changed,baseline,scope).posterLayout,baseline.posterLayout);
});
test('Custom replacements differ by asset URL; no-character category navigation is not a mutation',()=>{
  assert.equal(sameCharacter({id:'custom',src:'/old'},{id:'custom',src:'/new'}),false);
  assert.equal(sameCharacter({id:'none',src:null,category:'Custom'},{id:'none',src:null,category:'Others'}),true);
});
test('Vertical and original crop ratios remain inside image bounds at all pan/zoom extremes',()=>{
  for(const [w,h] of [[1920,1080],[600,1800],[1200,1200]]) {
    for(const ratio of [9/16,2/3,3/4,4/5,1,w/h]) {
      for(const zoom of [1,2,3]) for(const x of [0,.5,1]) for(const y of [0,.5,1]) {
        const c=imageCrop(w,h,ratio,zoom,x,y);
        assert.ok(c.x>=0&&c.y>=0&&c.x+c.width<=w+.00001&&c.y+c.height<=h+.00001);
        assert.ok(Math.abs(c.width/c.height-ratio)<.00001);
      }
    }
  }
});
