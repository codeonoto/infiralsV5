import {oracleTeamDatabase} from './oracle-team-data.mjs';
import {writeFileSync} from 'node:fs';
const db=await oracleTeamDatabase();
try{
 const tables=(await db.query("select table_name from information_schema.tables where table_schema='esports_studio'")).rows;
 const events=(await db.query('select id,game,revision,draft,published from esports_studio.events order by id')).rows;
 const catalog=(await db.query('select id,event from esports_studio.catalog order by id')).rows;
 const teams=new Map();
 function visit(value,event,slot){if(!value||typeof value!=='object')return;if(Array.isArray(value)){for(const item of value)visit(item,event,slot);return;}if(typeof value.id==='string'&&(typeof value.name==='string'||typeof value.team==='string')&&'logoSrc' in value&&('roster' in value||'played' in value||'seed' in value)){const name=value.name??value.team,key=event.game+':'+name;const row=teams.get(key)??{game:event.game,id:value.id,name,countries:[],events:[],slots:[]};if(value.countryCode&&!row.countries.includes(value.countryCode))row.countries.push(value.countryCode);if(!row.events.includes(event.id))row.events.push(event.id);if(!row.slots.includes(slot))row.slots.push(slot);teams.set(key,row);}for(const child of Object.values(value))visit(child,event,slot);}
 for(const event of events){visit(event.draft,event,'draft');visit(event.published,event,'published');}
 for(const row of catalog)visit(row.event,{id:row.id,game:row.event.game},'catalog');
 writeFileSync('outputs/profile-404-poster/team-country-inventory.json',JSON.stringify({tables,events:events.map(e=>({id:e.id,game:e.game,revision:e.revision,published:!!e.published})),teams:[...teams.values()]},null,2));
 console.log(JSON.stringify({events:events.length,catalog:catalog.length,teams:teams.size}));
}finally{await db.end();}
