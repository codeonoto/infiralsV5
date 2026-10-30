import {oracleTeamDatabase} from './oracle-team-data.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
const db=await oracleTeamDatabase();try{const rows=(await db.query('select id,game,revision,draft,published from esports_studio.events order by game,id')).rows;mkdirSync('output/qa/event-logo-variants',{recursive:true});writeFileSync('output/qa/event-logo-variants/before.json',JSON.stringify(rows));console.log(JSON.stringify(rows.map(r=>({id:r.id,game:r.game,draft:r.draft?.event?.logoSrc,published:r.published?.event?.logoSrc})),null,2));}finally{await db.end();}
