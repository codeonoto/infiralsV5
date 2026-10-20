import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeProfileDraft} from '../src/components/account/profile-design/profile-draft-merge.ts';

const base={identity:{displayName:'Member',firstName:'',lastName:'',bio:'Original',dob:'2000-01-01',pronouns:'none',location:'',avatar:''},theme:{mode:'light',start:'#ffffff',end:'#eeeeee',text:'#111111'},character:{id:'none',name:'None',category:'Others',src:null},socials:{},gaming:{},favorites:[],spotify:''};
const copy=()=>structuredClone(base);

test('poster layout conflicts are explicit and other saves do not drop local arrangement changes',()=>{
  const mine=copy(),saved=copy();mine.posterLayout={version:1,layers:['mine']};saved.posterLayout={version:1,layers:['other']};
  assert.deepEqual(mergeProfileDraft(base,mine,saved).conflicts.map(c=>c.key),['posterLayout']);
  assert.deepEqual(mergeProfileDraft(base,mine,saved,{posterLayout:'saved'}).draft.posterLayout,saved.posterLayout);
  delete saved.posterLayout;saved.identity.bio='Remote bio';
  const merged=mergeProfileDraft(base,mine,saved);assert.deepEqual(merged.conflicts,[]);assert.equal(merged.draft.identity.bio,'Remote bio');assert.deepEqual(merged.draft.posterLayout,mine.posterLayout);
});
test('different fields combine without losing either tab or mutating its inputs',()=>{
  const mine=copy(),saved=copy();mine.identity.bio='My draft';saved.identity.displayName='Saved name';
  const before=JSON.stringify([base,mine,saved]);
  const result=mergeProfileDraft(base,mine,saved);
  assert.equal(result.draft.identity.bio,'My draft');assert.equal(result.draft.identity.displayName,'Saved name');
  assert.deepEqual(result.conflicts,[]);assert.equal(JSON.stringify([base,mine,saved]),before);
});
test('same-field edits require a choice and support keeping either value',()=>{
  const mine=copy(),saved=copy();mine.identity.bio='My draft';saved.identity.bio='Other tab';
  const result=mergeProfileDraft(base,mine,saved);
  assert.deepEqual(result.conflicts.map(c=>c.key),['identity.bio']);
  assert.equal(mergeProfileDraft(base,mine,saved,{'identity.bio':'mine'}).draft.identity.bio,'My draft');
  assert.equal(mergeProfileDraft(base,mine,saved,{'identity.bio':'saved'}).draft.identity.bio,'Other tab');
});
test('matching changes are not conflicts; unchanged private fields take the saved version',()=>{
  const mine=copy(),saved=copy();mine.identity.bio=saved.identity.bio='Same change';saved.identity.dob='2001-01-01';
  const result=mergeProfileDraft(base,mine,saved);
  assert.deepEqual(result.conflicts,[]);assert.equal(result.draft.identity.dob,'2001-01-01');
});
test('unsaved music and character stay local while saved identity changes are adopted',()=>{
  const mine=copy(),saved=copy();mine.spotify='https://soundcloud.com/artist/song';mine.character={id:'custom',name:'Custom',category:'Custom',src:'/api/profile-media/staged'};saved.identity.bio='Other bio';
  const result=mergeProfileDraft(base,mine,saved);
  assert.equal(result.draft.spotify,mine.spotify);assert.deepEqual(result.draft.character,mine.character);assert.equal(result.draft.identity.bio,'Other bio');
});
test('provider count refreshes are remote metadata, not edits or conflicts',()=>{
  const original=copy();original.socials.youtube={username:'Channel',url:'https://youtube.com/@channel',count:10};
  const mine=structuredClone(original),saved=structuredClone(original);mine.socials.youtube.count=11;saved.socials.youtube.count=12;
  const result=mergeProfileDraft(original,mine,saved);
  assert.deepEqual(result.conflicts,[]);assert.equal(result.draft.socials.youtube.count,12);
});
test('different providers merge independently and same-provider removal conflicts are explicit',()=>{
  const original=copy();original.socials.x={username:'old',url:'https://x.com/old'};
  const mine=structuredClone(original),saved=structuredClone(original);delete mine.socials.x;saved.socials.x={username:'new',url:'https://x.com/new'};saved.socials.youtube={username:'Channel',url:'https://youtube.com/@channel'};
  const result=mergeProfileDraft(original,mine,saved,{'socials.x':'saved'});
  assert.deepEqual(result.conflicts.map(c=>c.key),['socials.x']);assert.equal(result.draft.socials.x.username,'new');assert.equal(result.draft.socials.youtube.username,'Channel');
  assert.equal(mergeProfileDraft(original,mine,saved,{'socials.x':'mine'}).draft.socials.x,undefined);
});
test('avatar and block selection merge as one field; gallery browsing is not a character edit',()=>{
  const mine=copy(),saved=copy();mine.identity.blockAvatar='dirt';saved.identity.avatar='/api/profile-media/new';mine.character.category='Custom';saved.character={id:'jett',name:'Jett',category:'VALORANT',src:'/jett.webp'};
  const result=mergeProfileDraft(base,mine,saved,{'identity.avatar':'saved'});
  assert.deepEqual(result.conflicts.map(c=>c.key),['identity.avatar']);assert.equal(result.draft.identity.avatar,saved.identity.avatar);assert.equal(result.draft.identity.blockAvatar,undefined);assert.equal(result.draft.character.id,'jett');
});
test('favorite arrays and theme changes require explicit choice when both tabs differ',()=>{
  const mine=copy(),saved=copy();mine.favorites=['mine'];saved.favorites=['saved'];mine.theme.start='#000000';saved.theme.end='#222222';
  const result=mergeProfileDraft(base,mine,saved,{favorites:'saved',theme:'mine'});
  assert.deepEqual(result.conflicts.map(c=>c.key),['theme','favorites']);assert.deepEqual(result.draft.favorites,['saved']);assert.deepEqual(result.draft.theme,mine.theme);
});
