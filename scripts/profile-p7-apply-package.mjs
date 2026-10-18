// Preparation only: emits one atomic held-off bundle; never connects/applies hosted.
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
export const profileApplyOrder=[
  '20261014032728_member_profile_p2.sql',
  '20261014043709_member_profile_p3_boundary.sql',
  '20261014092355_member_profile_p7_release_operations.sql',
  '20261014102602_member_profile_region_selection.sql',
];
export async function profileApplyPackage() {
  const artifacts=[];const bodies=[];
  for(const file of profileApplyOrder) {
    const source=await fs.readFile('supabase/migrations/'+file,'utf8');
    const start=source.match(/^(?:\s|--[^\n]*\n)*begin;/i);
    if(!start||!/commit;\s*$/i.test(source))throw new Error('Unexpected outer migration transaction: '+file);
    artifacts.push({file,sha256:createHash('sha256').update(source).digest('hex')});
    bodies.push('-- Artifact '+file+'\n'+source.slice(start[0].length).replace(/commit;\s*$/i,''));
  }
  // A SQL-editor baseline can have no CLI ledger. Initialize its standard shape
  // in the same transaction; history rows are recorded by the guarded operator.
  const sql='BEGIN;\n'+bodies.join('\n')+"\nCREATE SCHEMA IF NOT EXISTS supabase_migrations;\nCREATE TABLE IF NOT EXISTS supabase_migrations.schema_migrations(version text primary key,statements text[],name text);\nDO $$ BEGIN IF (select enabled or maintenance_enabled from member_profile.release_settings where singleton) THEN RAISE EXCEPTION 'RELEASE_HOLD_NOT_SET'; END IF; END $$;\nCOMMIT;\n";
  return {sql,artifacts,sha256:createHash('sha256').update(sql).digest('hex')};
}
if(process.argv[1]?.replaceAll('\\','/').endsWith('/profile-p7-apply-package.mjs')) {
  const result=await profileApplyPackage();
  await fs.mkdir('output/qa/p7-release',{recursive:true});
  await fs.writeFile('output/qa/p7-release/reviewed-held-profile-apply.sql',result.sql);
  await fs.writeFile('docs/accounts/profile/evidence/p7-atomic-apply-package-20261014.json',JSON.stringify({date:'2026-10-14',status:'PREPARED_NOT_APPLIED',scope:'P2/P3/P7/region artifact bodies in one transaction; original files preserved, only outer transaction wrappers removed',artifacts:result.artifacts,bundleSha256:result.sha256,bundle:'ignored output/qa/p7-release/reviewed-held-profile-apply.sql',excluded:'Existing onboarding migration; owner data backfill; runtime credentials; release enable; website deployment',postcondition:'DB release and maintenance gates remain false',hostedApplied:false},null,2)+'\n');
  console.log('Atomic held-off migration bundle prepared; no connection/apply performed.');
}
