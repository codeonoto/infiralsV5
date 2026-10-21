import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {profileTextParts} from '../src/lib/member-profile/flag-text.mjs';
import {posterFavouritesSize} from '../src/lib/member-profile/poster-layout.mjs';

test('profile flags render local assets without changing literal text or other emoji',async()=>{
 const value='Made in 🇮🇳 · IN · 🇺🇸🇬🇧 · 🎮 <script> 🚩';
 const parts=profileTextParts(value);
 assert.equal(parts.map(part=>part.text).join(''),value);
 assert.deepEqual(parts.filter(part=>part.flag).map(part=>part.flag),['in','us','gb']);
 for(const part of parts.filter(part=>part.flag))assert.match(await fs.readFile(`public/assets/emoji/flags/${part.flag}.svg`,'utf8'),/<svg/);
 assert.deepEqual(profileTextParts('IN and US'),[{text:'IN and US'}]);
 assert.equal(profileTextParts('🇿🇿')[0].flag,undefined);
 assert.deepEqual(profileTextParts(''),[]);
 const england='\u{1f3f4}\u{e0067}\u{e0062}\u{e0065}\u{e006e}\u{e0067}\u{e007f}';
 assert.equal(profileTextParts(england)[0].flag,'gb-eng');
});

test('poster favourite bounds follow one through six rows and cap excessive counts',()=>{
 const sizes=[1,2,3,4,5,6].map(posterFavouritesSize);
 assert.equal(sizes[0].height,156);assert.equal(sizes[2].height,324);assert.equal(sizes[5].height,576);
 assert.ok(sizes.every(size=>size.width===sizes[0].width));
 assert.deepEqual(posterFavouritesSize(20),sizes[5]);
});
