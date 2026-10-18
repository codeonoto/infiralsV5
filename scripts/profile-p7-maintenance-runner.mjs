// Safe entry point: one read-only dry run. No production cleanup or scheduler mode.
import fs from 'node:fs/promises';
import path from 'node:path';
import pg from 'pg';
import {maintenanceCycle} from './lib/profile-p7-maintenance.mjs';

if(process.argv.length!==3||process.argv[2]!=='--dry-run')throw new Error('Only --dry-run is supported; no deployment, scheduler or live deletion mode.');
let pool,failed=false;
try {
  const source=await fs.readFile('.env.local','utf8');
  function value(name,optional=false) {
    const matches=[...source.matchAll(new RegExp('^\\s*'+name+'\\s*=\\s*(.*)$','gm'))];
    if(optional&&matches.length===0)return null;if(matches.length!==1)throw new Error('CONFIGURATION');
    let text=matches[0][1].trim();if(['"',"'"].includes(text[0])&&text.at(-1)===text[0])text=text.slice(1,-1);return text;
  }
  const target='uvyolagblkpfmagfxskg',url=new URL(value('MEMBER_PROFILE_DATABASE_URL'));
  if(!url.hostname.endsWith('.pooler.supabase.com')||url.username!=='member_profile_adapter.'+target)throw new Error('TARGET');
  for(const name of ['sslmode','sslcert','sslkey','sslrootcert'])url.searchParams.delete(name);
  const certificate=value('MEMBER_PROFILE_DATABASE_CA_FILE');if(!certificate)throw new Error('CERTIFICATE_REQUIRED');
  pool=new pg.Pool({connectionString:url.toString(),ssl:{ca:await fs.readFile(path.resolve(certificate),'utf8'),rejectUnauthorized:true},max:4,connectionTimeoutMillis:10000,statement_timeout:10000,idleTimeoutMillis:1000});
  const result=await maintenanceCycle({pool,storage:null,storageOrigin:'https://'+target+'.supabase.co'});
  const evidence={date:'2026-10-14',status:'PASS',scope:'Actual restricted hosted CA-TLS connection, dry-run cycle only',target,result,scheduled:false,realDataDeleted:false,objectRequestsMade:false,productionCleanupAuthorized:false};
  await fs.writeFile('docs/accounts/profile/evidence/p7-maintenance-hosted-dryrun-20261014.json',JSON.stringify(evidence,null,2)+'\n');
  console.log(JSON.stringify({status:'PASS',...result,scheduled:false,noDeletion:true}));
}catch(error){failed=true;console.error(JSON.stringify({status:'FAIL',code:/^[A-Z0-9_]+$/.test(error.code??error.message)?error.code??error.message:'WITHHELD',rawDiagnosticSuppressed:true}));}
finally{await pool?.end().catch(()=>{});}
if(failed)process.exit(1);
