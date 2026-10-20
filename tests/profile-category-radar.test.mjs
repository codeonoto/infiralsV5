import test from 'node:test';
import assert from 'node:assert/strict';
import {categoryRadarStatistics} from '../src/lib/member-profile/library-statistics.mjs';

test('FIFA contributes its full playtime to Sports and Simulation without duplicate aliases',()=>{
  const result=categoryRadarStatistics([{hours:23,game:{category:'Sports',categories:['Sports','Simulation','simulation'],genre:'Sports · Simulation'}}],record=>record.game);
  assert.deepEqual(result,[{category:'Sports',games:1,hours:23},{category:'Simulation',games:1,hours:23}]);
});
test('all five assigned categories receive a game, missing games and unknown playtime stay safe',()=>{
  const categories=['Action','Adventure','RPG','Survival','Sandbox'];
  const result=categoryRadarStatistics([{hours:10,game:{category:'Action',categories}},{hours:null,game:{category:'Action',categories}},{hours:999}],record=>record.game);
  assert.equal(result.length,5);
  for(const row of result){assert.equal(row.games,2);assert.equal(row.hours,10);}
});

import {radarPlaytimeFraction} from "../src/lib/member-profile/radar-layout.mjs";
test("radar playtime fills at 1000 hours and safely clamps outliers",()=>{assert.equal(radarPlaytimeFraction(100),.1);assert.equal(radarPlaytimeFraction(500),.5);assert.equal(radarPlaytimeFraction(1000),1);assert.equal(radarPlaytimeFraction(5000),1);assert.equal(radarPlaytimeFraction(-2),0);});
