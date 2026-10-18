// Repair saved catalog metadata only. Never transmit private library titles.
import fs from 'node:fs/promises';
import pg from 'pg';
import {normalizeGameCategories,needsCategoryCheck,categoryLabels} from '../src/lib/member-profile/game-categories.mjs';
const url=new URL(process.env.PROFILE_RELEASE_DATABASE_URL);
const target=new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname.split('.')[0];
if(!((url.hostname.endsWith('.pooler.supabase.com')&&url.username===`postgres.${target}`)||url.hostname===`db.${target}.supabase.co`))throw Error('TARGET_MISMATCH');
for(const key of ['sslmode','sslcert','sslkey','sslrootcert'])url.searchParams.delete(key);
const db=new pg.Client({connectionString:url.toString(),ssl:{ca:await fs.readFile(process.env.MEMBER_PROFILE_DATABASE_CA_FILE,'utf8'),rejectUnauthorized:true},connectionTimeoutMillis:10000,statement_timeout:15000});
try{
 await db.connect();
 const rows=(await db.query('select c.game_id,c.title,c.category,c.metadata from member_profile.catalog c where exists(select 1 from member_profile.library l where l.game_id=c.game_id)')).rows;
 const changes=[];
 for(const row of rows){
  if(!row.metadata)continue;
  const current={...row.metadata,id:row.game_id,name:row.metadata?.name??row.title,category:row.category};
  let resolved=normalizeGameCategories(current);
  // This fixed public app ID identifies Wallpaper Engine, not a player account.
  if(current.storeUrl==='https://store.steampowered.com/app/431960/'){
   const response=await fetch('https://store.steampowered.com/api/appdetails?appids=431960&l=english',{signal:AbortSignal.timeout(10000)});
   if(!response.ok)throw Error('PUBLIC_METADATA_UNAVAILABLE');
   const data=(await response.json())['431960'];
   if(!data?.success)throw Error('PUBLIC_METADATA_UNAVAILABLE');
   const categories=categoryLabels((data.data.genres??[]).map(genre=>genre.description));
   if(!categories.some(category=>['Utilities','Animation & Modeling','Design & Illustration','Software'].includes(category)))throw Error('SOFTWARE_NOT_VERIFIED');
   resolved={...current,category:categories.includes('Utilities')?'Utilities':'Software',categories:categoryLabels(['Software',...categories]),genre:categories.join(' · '),categorySource:'steam-store'};
  }
  if(needsCategoryCheck(resolved))throw Error('UNRESOLVED_CATEGORY');
  const patch={category:resolved.category,categories:resolved.categories,genre:resolved.genre,categorySource:resolved.categorySource};
  if(JSON.stringify(patch)!==JSON.stringify({category:current.category,categories:current.categories,genre:current.genre,categorySource:current.categorySource}))changes.push({id:row.game_id,title:row.title,patch});
 }
 console.log(JSON.stringify({planned:changes.map(change=>({title:change.title,category:change.patch.category})),checked:rows.length}));
 if(process.argv.includes('--apply')){
  await db.query('begin');
  const before=(await db.query('select to_jsonb(l) data from member_profile.library l order by id')).rows;
  for(const change of changes)await db.query("update member_profile.catalog set category=$2,metadata=coalesce(metadata,'{}'::jsonb)||$3::jsonb where game_id=$1",[change.id,change.patch.category,JSON.stringify(change.patch)]);
  const after=(await db.query('select to_jsonb(l) data from member_profile.library l order by id')).rows;
  if(JSON.stringify(before)!==JSON.stringify(after))throw Error('LIBRARY_CHANGED');
  await db.query('commit');
  console.log(JSON.stringify({status:'APPLIED',updated:changes.length,libraryRecordsUnchanged:true}));
 }
}catch{
 await db.query('rollback').catch(()=>{});
 console.error('CATEGORY_REPAIR_FAILED');process.exitCode=1;
}finally{await db.end();}
