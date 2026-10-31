import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(specifier,context,nextResolve){if(specifier.startsWith('@/'))return nextResolve(new URL('../src/'+specifier.slice(2)+'.ts',import.meta.url).href,context);return nextResolve(specifier,context);}});
const {studioStandings}=await import('../src/lib/esports/studio-model.ts');
const {archiveStandings}=await import('../src/lib/esports/event-archive.ts');
// Two teams tie on total points; one has wins, the other position points.
const tiedTeams=[{id:'position',name:'Position',qualifications:[]},{id:'finish',name:'Finish',qualifications:[]},{id:'total',name:'Total',qualifications:[]}];
const tiedRows=[{teamId:'position',played:2,wins:0,placement:12,eliminations:8,bonus:0},{teamId:'finish',played:2,wins:1,placement:5,eliminations:15,bonus:0},{teamId:'total',played:2,wins:0,placement:1,eliminations:20,bonus:0}];
const archive={teams:tiedTeams,stages:[{id:'final',teamIds:tiedTeams.map(t=>t.id),groups:[],baseline:{throughMatch:2,rows:tiedRows}}],placementPoints:{},matches:[]};
const document=tieBreakers=>({event:{archive},stageId:'final',matches:[],tieBreakers});
test('Studio uses the configured tie-break order after total points',()=>{
  // Default (no saved order) is Match wins first, exactly as the editor shows.
  assert.deepEqual(studioStandings(document(undefined)).map(t=>t.id),['total','finish','position']);
  assert.deepEqual(studioStandings(document(['eliminations','wins'])).map(t=>t.id),['total','finish','position']);
  assert.deepEqual(studioStandings(document(['wins','placement'])).map(t=>t.id),['total','finish','position']);
  // Placement points only win the tie when they are configured ahead of wins.
  assert.deepEqual(studioStandings(document(['placement','wins'])).map(t=>t.id),['total','position','finish']);
});
test('configured Match wins outrank placement points for tied totals',()=>{
  // Reproduced from the live BMIC 2026 table: both on 78, K9 have two WWCDs.
  const teams=[{id:'kinotrope',name:'KINOTROPE gaming',qualifications:[]},{id:'k9',name:'K9 Esports',qualifications:[]}];
  const rows=[{teamId:'kinotrope',played:12,wins:0,placement:29,eliminations:49,bonus:0},{teamId:'k9',played:12,wins:2,placement:27,eliminations:51,bonus:0}];
  const event={teams,stages:[{id:'final',teamIds:teams.map(t=>t.id),groups:[],baseline:{throughMatch:12,rows}}],placementPoints:{},matches:[]};
  const standings=tieBreakers=>studioStandings({event:{archive:event},stageId:'final',matches:[],tieBreakers});
  assert.deepEqual(standings(['wins','placement','eliminations','last-match-placement']).map(t=>t.id),['k9','kinotrope']);
  assert.deepEqual(standings(['placement','wins']).map(t=>t.id),['kinotrope','k9']);
  assert.deepEqual(standings(undefined).map(t=>t.id),['k9','kinotrope']);
});
test('archive prioritizes position points ahead of wins and finishes',()=>assert.deepEqual(archiveStandings(archive,[]).map(t=>t.teamId),['total','position','finish']));
