// Check the exact catalog-only repair before applying it to the connected backend.
import fs from 'node:fs/promises';
import pg from 'pg';
import {gameCategoryNames} from '../src/lib/member-profile/game-categories.mjs';
const url=new URL(process.env.PROFILE_RELEASE_DATABASE_URL);
const target=new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname.split('.')[0];
if(!((url.hostname.endsWith('.pooler.supabase.com')&&url.username===`postgres.${target}`)||url.hostname===`db.${target}.supabase.co`))throw Error('TARGET_MISMATCH');
for(const key of ['sslmode','sslcert','sslkey','sslrootcert'])url.searchParams.delete(key);
const db=new pg.Client({connectionString:url.toString(),ssl:{ca:await fs.readFile(process.env.MEMBER_PROFILE_DATABASE_CA_FILE,'utf8'),rejectUnauthorized:true},connectionTimeoutMillis:10000,statement_timeout:15000});
const sql=await fs.readFile('supabase/migrations/20261016091534_member_profile_catalog_categories.sql','utf8');
try{
 await db.connect();await db.query('begin');
 await db.query(sql.replace(/^begin;\s*/,'').replace(/commit;\s*$/,''));
 await db.query('set local role service_role');
 for(const [index,category] of [...gameCategoryNames,'Others'].entries())await db.query('insert into member_profile.catalog(game_id,provider,title,category,ranks,metadata) values($1,$2,$3,$4,$5,$6)',[`category-check-${index}`,'manual','Category validation',category,[],{}]);
 await db.query('rollback');console.log(JSON.stringify({status:'DRY_RUN_PASS',acceptedCategories:gameCategoryNames.length+1,memberDataChanged:false}));
}catch(error){await db.query('rollback').catch(()=>{});console.error(JSON.stringify({status:'FAIL',code:error.code??'FAILED'}));process.exitCode=1;}finally{await db.end();}
