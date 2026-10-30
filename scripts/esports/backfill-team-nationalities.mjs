import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import path from 'node:path';
import {oracleTeamDatabase,oracleOperatorSql} from './oracle-team-data.mjs';
import {nationalityMap,backfillNationalityTree,withoutNationalities} from './team-nationality-backfill-model.mjs';
const apply=process.argv.includes('--apply');
const manifest=JSON.parse(readFileSync('scripts/esports/data/team-nationalities-20261029.json','utf8'));
const map=nationalityMap(manifest.entries),db=await oracleTeamDatabase();
try{
 const events=(await db.query('select * from esports_studio.events order by id')).rows;
 const catalog=(await db.query('select * from esports_studio.catalog order by id')).rows;
 const changedEvents=[],changedCatalog=[],missing=new Set(),conflicts=new Set();let occurrences=0;
 function patch(original,game){const result=backfillNationalityTree(original,game,map);assert.deepEqual(withoutNationalities(result.value),withoutNationalities(original));occurrences+=result.changes;for(const name of result.missing)missing.add(name);for(const name of result.conflicts)conflicts.add(name);return result;}
 for(const row of events){const draft=patch(row.draft,row.game),published=patch(row.published,row.game);if(draft.changes+published.changes)changedEvents.push({before:row,draft:draft.value,published:published.value});}
 for(const row of catalog){const result=patch(row.event,row.game);if(result.changes)changedCatalog.push({before:row,event:result.value});}
 if(conflicts.size)throw Error('Existing country values conflict with the reviewed mapping; no changes applied.');
 const report={applied:apply,verifiedNames:manifest.entries.length,eventRecords:changedEvents.length,catalogRecords:changedCatalog.length,teamOccurrences:occurrences,unresolved:[...missing]};
 if(apply&&occurrences){
  const directory=path.resolve('output/qa/team-nationality-backfill');mkdirSync(directory,{recursive:true});
  const backup=path.join(directory,new Date().toISOString().replace(/[:.]/g,'-')+'-before.json');
  writeFileSync(backup,JSON.stringify({at:new Date().toISOString(),events:changedEvents.map(row=>row.before),catalog:changedCatalog.map(row=>row.before),manifest},null,2),{mode:0o600,flag:'wx'});
  const actor=(await db.query("select user_id from esports_studio.members where role='owner' order by created_at,user_id limit 1")).rows[0]?.user_id;if(!actor)throw Error('Owner audit identity unavailable.');
  const note='Owner-requested team nationality metadata backfill (2026-10-29); source map: scripts/esports/data/team-nationalities-20261029.json. Scores and rosters unchanged.';
  const payload=JSON.stringify({events:changedEvents,catalog:changedCatalog,actor,note}),tag='$country_'+randomUUID().replaceAll('-','')+'$';if(payload.includes(tag))throw Error('Unsafe delimiter');
  // Catalog remains read-only for the application role. The existing operator
  // route applies this metadata transaction without granting new permissions.
  oracleOperatorSql(`begin;
set local lock_timeout='5s';
set local statement_timeout='30s';
create temporary table nationality_patch(payload jsonb) on commit drop;
insert into nationality_patch values(${tag}${payload}${tag}::jsonb);
do $apply_nationalities$
declare item jsonb; data jsonb; actor uuid;
begin
 select payload into data from nationality_patch; actor=(data->>'actor')::uuid;
 for item in select jsonb_array_elements(data->'events') loop
  update esports_studio.events set draft=item->'draft',published=nullif(item->'published','null'::jsonb),revision=revision+1,updated_at=now(),updated_by=actor
   where id=item->'before'->>'id' and revision=(item->'before'->>'revision')::int and draft=item->'before'->'draft' and coalesce(published,'null'::jsonb)=item->'before'->'published';
  if not found then raise exception 'Concurrent event edit; transaction cancelled'; end if;
  insert into esports_studio.history(event_id,revision,actor_id,action,note,document) values(item->'before'->>'id',(item->'before'->>'revision')::int+1,actor,'save',data->>'note',item->'draft');
 end loop;
 for item in select jsonb_array_elements(data->'catalog') loop
  update esports_studio.catalog set event=item->'event' where id=item->'before'->>'id' and event=item->'before'->'event';
  if not found then raise exception 'Concurrent catalog edit; transaction cancelled'; end if;
 end loop;
end $apply_nationalities$;
commit;`);
  report.backup=backup;
  const afterEvents=(await db.query('select id,draft,published from esports_studio.events where id=any($1::text[])',[changedEvents.map(row=>row.before.id)])).rows;
  for(const row of afterEvents){const expected=changedEvents.find(item=>item.before.id===row.id);assert.deepEqual(row.draft,expected.draft);assert.deepEqual(row.published,expected.published);}
  const afterCatalog=(await db.query('select id,event from esports_studio.catalog where id=any($1::text[])',[changedCatalog.map(row=>row.before.id)])).rows;
  for(const row of afterCatalog)assert.deepEqual(row.event,changedCatalog.find(item=>item.before.id===row.id).event);
  writeFileSync(path.join(directory,'latest-result.json'),JSON.stringify({...report,checkedAt:new Date().toISOString()},null,2),{mode:0o600});
 }
 console.log(JSON.stringify(report,null,2));
}finally{await db.end();}
