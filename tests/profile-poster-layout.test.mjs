import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultPosterLayout,parsePosterLayout,resolvePosterLayout,posterPosition,posterAppearance,randomPosterGradient} from '../src/lib/member-profile/poster-layout.mjs';
import {profile} from '../src/lib/member-profile/validation.mjs';

const content=()=>({displayName:'Poster test',firstName:'PRIVATE_FIRST',lastName:'PRIVATE_LAST',dob:'2000-02-29',bio:'Public bio',pronouns:'none',location:'',avatarAssetId:null,avatarPreference:'initials',character:{kind:'none',galleryId:null,assetId:null},appearance:{mode:'light',start:'#aabbcc',end:'#112233'},socialLinks:[],gamingLinks:[],favouriteGameIds:[],spotify:null});

test('layout round-trips position, rotation and back-to-front order without changing the default',()=>{
  const initial=defaultPosterLayout(),changed=structuredClone(initial);
  changed.layers.reverse(); changed.layers[0].x=400.1; changed.layers[0].rotation=-17;
  assert.deepEqual(parsePosterLayout(changed),changed);
  assert.notDeepEqual(initial,changed);assert.deepEqual(defaultPosterLayout(),initial);
  assert.equal(parsePosterLayout(null),null);assert.deepEqual(resolvePosterLayout(undefined),initial);
});
test('layout rejects arbitrary fields, missing or duplicate layers, CSS and nonfinite/outside positions',()=>{
  const bad=[{...defaultPosterLayout(),secret:'PRIVATE_CANARY'},{...defaultPosterLayout(),version:6}];
  for(const mutate of [l=>l.layers.pop(),l=>l.layers[0].id='__proto__',l=>l.layers[0].id='socials',l=>l.layers[0].x=Infinity,l=>l.layers[0].x=-1000,l=>l.layers[0].y=2000,l=>l.layers[0].rotation=46,l=>l.layers[0].x='rotate(5deg)',l=>l.layers[0].url='PRIVATE_CANARY',l=>l.layers[0].locked='yes',l=>l.layers[0].opacity=101,l=>l.layers[0].opacity=-1,l=>l.theme='css',l=>l.patternOpacity=101,l=>l.patternOpacity=-1,l=>l.patternOpacity='4',l=>l.layers[0].hidden='yes',l=>l.gradient={start:'red',end:'#aabbcc'},l=>l.gradient={start:'#123456',end:'#abcdef',url:'PRIVATE_CANARY'}]){
    const layout=defaultPosterLayout();mutate(layout);bad.push(layout);
  }
  for(const layout of bad){assert.throws(()=>parsePosterLayout(layout));assert.deepEqual(resolvePosterLayout(layout),defaultPosterLayout());}
});
test('pointer positions stay recoverable on the canvas and profile input validates optional layouts',()=>{
  const p=posterPosition('socials',-10000,10000,180);
  assert.deepEqual(p,{x:-244.5,y:1124.5,rotation:45});
  const edge=defaultPosterLayout();Object.assign(edge.layers.find(l=>l.id==='socials'),{x:-244.5,y:1124.5,rotation:-14.25});
  assert.deepEqual(parsePosterLayout(edge).layers.find(l=>l.id==='socials'),{id:'socials',x:-244.5,y:1124.5,rotation:-14.3,locked:false,opacity:92,hidden:false});
  const valid=content();assert.equal('posterLayout' in profile(valid),false);
  assert.equal(profile({...valid,posterLayout:null}).posterLayout,null);
  assert.deepEqual(profile({...valid,posterLayout:defaultPosterLayout()}).posterLayout,defaultPosterLayout());
  assert.throws(()=>profile({...valid,posterLayout:{html:'PRIVATE_CANARY'}}),e=>e.code==='FIELD_INVALID');
});

 test('legacy arrangements upgrade without losing their stack; theme, locks and surface settings round-trip',()=>{
  const old={version:1,layers:defaultPosterLayout().layers.filter(layer=>layer.id!=='connections').map(({id,x,y,rotation})=>({id,x,y,rotation}))};old.layers.find(l=>l.id==='socials').x=615;
  const result=parsePosterLayout(old);assert.equal(result.version,5);assert.equal(result.theme,'inherit');assert.equal(result.layers.find(l=>l.id==='socials').x,549);assert.deepEqual(result.layers.slice(0,8).map(l=>l.id),old.layers.map(l=>l.id));
  assert.equal(result.patternOpacity,4);
  const {patternOpacity,gradient,...v2}=result;v2.layers=v2.layers.filter(layer=>layer.id!=='connections').map(({hidden,...layer})=>layer);v2.version=2;v2.layers.find(l=>l.id==='socials').y=905;const upgraded=parsePosterLayout(v2);assert.equal(upgraded.layers.find(l=>l.id==='socials').y,860);assert.equal(upgraded.patternOpacity,4);
  result.theme='dark';result.patternOpacity=12;result.layers[0].locked=true;result.layers[0].opacity=0;assert.deepEqual(parsePosterLayout(result),result);
 });

test('poster appearance inherits by default and overrides gradient and mode independently without mutating the profile',()=>{
 const appearance={mode:'dark',start:'#112233',end:'#445566'},layout=defaultPosterLayout();assert.deepEqual(posterAppearance(appearance,layout),appearance);
 layout.gradient={start:'#aabbcc',end:'#ddeeff'};assert.deepEqual(posterAppearance(appearance,layout),{...appearance,...layout.gradient});layout.theme='light';assert.equal(posterAppearance(appearance,layout).mode,'light');assert.equal(appearance.mode,'dark');assert.equal(appearance.start,'#112233');
 layout.gradient=null;assert.equal(posterAppearance(appearance,layout).start,appearance.start);
 const customized=defaultPosterLayout();customized.layers[0].hidden=true;customized.gradient={start:'#AABBCC',end:'#DDEEFF'};const saved=parsePosterLayout(customized);assert.equal(saved.layers[0].hidden,true);assert.deepEqual(saved.gradient,{start:'#aabbcc',end:'#ddeeff'});
 for(const mode of ['light','dark']){const first=randomPosterGradient(mode,appearance);assert.ok(/^#[a-f0-9]{6}$/.test(first.start));assert.notDeepEqual(randomPosterGradient(mode,first),first);}
});
