import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(specifier,context,nextResolve){if(specifier.startsWith('@/'))return nextResolve(new URL('../src/'+specifier.slice(2)+'.ts',import.meta.url).href,context);return nextResolve(specifier,context);}});
const {studioStandings}=await import('../src/lib/esports/studio-model.ts');
const {archiveStandings}=await import('../src/lib/esports/event-archive.ts');
const teams=[{id:'position',name:'Position',qualifications:[]},{id:'finish',name:'Finish',qualifications:[]},{id:'total',name:'Total',qualifications:[]}];
const rows=[{teamId:'position',played:2,wins:0,placement:12,eliminations:8,bonus:0},{teamId:'finish',played:2,wins:1,placement:5,eliminations:15,bonus:0},{teamId:'total',played:2,wins:0,placement:1,eliminations:20,bonus:0}];
const archive={teams,stages:[{id:'final',teamIds:teams.map(t=>t.id),groups:[],baseline:{throughMatch:2,rows}}],placementPoints:{},matches:[]};
for(const tieBreakers of [undefined,['eliminations','wins'],['wins','placement']])test('Studio prioritizes position points after total: '+JSON.stringify(tieBreakers),()=>{
 const d={event:{archive},stageId:'final',matches:[],tieBreakers};
 assert.deepEqual(studioStandings(d).map(t=>t.id),['total','position','finish']);
});
test('archive prioritizes position points ahead of wins and finishes',()=>assert.deepEqual(archiveStandings(archive,[]).map(t=>t.teamId),['total','position','finish']));
