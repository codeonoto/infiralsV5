import {test} from 'node:test';
import assert from 'node:assert/strict';
import {navbarSurfacePath} from '../src/components/navigation/navbar-section-mask.ts';

test('section boundary remains at its real position within the navbar',()=>{
 const first=navbarSurfacePath({left:20,right:980,top:75,bottom:800,radius:0});
 const halfway=navbarSurfacePath({left:20,right:980,top:45,bottom:770,radius:0});
 assert.match(first,/M 20 75 H 980/);
 assert.match(halfway,/M 20 45 H 980/);
 assert.notEqual(first,halfway);
});
test('scaled rounded section retains its inset and circular corners',()=>{
 assert.equal(navbarSurfacePath({left:40,right:960,top:20,bottom:900,radius:64}), 'M 104 20 H 896 A 64 64 0 0 1 960 84 V 900 H 40 V 84 A 64 64 0 0 1 104 20 Z');
});
