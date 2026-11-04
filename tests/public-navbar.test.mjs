import {test} from 'node:test';
import assert from 'node:assert/strict';
import {publicNavbarPalette} from '../src/components/navigation/public-navbar-palette.ts';
function luminance(hex){return hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
test('all public palettes retain readable text, controls and register actions',()=>{
 for(const homepage of [false,true])for(const mode of ['light','dark'])for(const tone of ['canvas','white','dark','creators']){
  const p=publicNavbarPalette(mode,tone,homepage);
  for(const [bg,fg] of [['--public-bg','--public-ink'],['--nav-control-bg','--nav-control-fg'],['--public-button-bg','--public-button-ink']])assert.ok(contrast(p[bg],p[fg])>=4.5,`${mode}/${tone}/${bg}`);
 }
});
test('dark preference retains the approved shade across section crossings',()=>{
 for(const tone of ['canvas','white','dark'])assert.equal(publicNavbarPalette('dark',tone)['--public-bg'],'#141414');
});
test('light preference responds to the section without changing layout tokens',()=>{
 assert.equal(publicNavbarPalette('light','canvas')['--public-bg'],'#e5e5e5');
 assert.equal(publicNavbarPalette('light','white')['--public-bg'],'#ffffff');
 assert.equal(publicNavbarPalette('light','dark')['--public-bg'],'#141414');
});
