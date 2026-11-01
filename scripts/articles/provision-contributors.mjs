// Dry run: node scripts/articles/provision-contributors.mjs
// Release order: apply the migration, deploy reviewed code, then add --apply --release-sha <live sha>.
// Before rolling back to older code, revoke contributor staff grants; preserve accounts and article data.
// Existing Auth accounts are reused. No passwords, invitations or messages are generated.
import {mkdirSync,writeFileSync} from 'node:fs';
import {contributorRoster,quoteSql,contributorProvisionSql} from './contributor-provision-plan.mjs';
import {oracleOperatorSql} from '../esports/oracle-team-data.mjs';

const args=process.argv.slice(2),apply=args.includes('--apply');
const roster=structuredClone(contributorRoster);
const quote=quoteSql;
const snapshot=JSON.parse(oracleOperatorSql(`select json_build_object('members',(select coalesce(json_agg(m),'[]') from esports_studio.members m),'ownership',(select json_agg(json_build_object('id',a.id,'created_by',to_jsonb(a)->'created_by')) from article_room.articles a),'settings',(select row_to_json(s) from article_room.settings s where id=1),'accounts',(select json_agg(json_build_object('id',p.user_id,'username',p.username,'confirmed',u.email_confirmed_at is not null)) from public.account_profiles p join auth.users u on u.id=p.user_id where p.username in (${roster.map(row=>quote(row.username)).join(',')})));`));
for(const row of roster){
  const matches=snapshot.accounts.filter(account=>account.username===row.username);
  if(matches.length!==1||!matches[0].confirmed)throw Error('Confirmed account missing: '+row.username);
  const authors=snapshot.settings.authors.filter(author=>(author.gamertag?`${author.name} (${author.gamertag})`:author.name)===row.label);
  if(authors.length!==1)throw Error('Unique saved author missing: '+row.label);
  row.actor=matches[0].id;row.authorId=authors[0].id;
  const member=snapshot.members.find(member=>member.user_id===row.actor);
  if(row.contributor&&member&&member.role!=='article_editor')throw Error('Review existing staff role: '+row.username);
}
console.log(JSON.stringify({mode:apply?'apply':'dry-run',accounts:roster.map(({username,authorId,contributor})=>({username,authorId,role:contributor?'article_editor':'preserve existing owner role'})),testingOwner:'preserved',productionChanged:false}));
if(!apply)process.exit(0);
const sha=args[args.indexOf('--release-sha')+1];
if(!/^[a-f0-9]{40}$/.test(sha??''))throw Error('Expected --release-sha <reviewed live commit>');
const response=await fetch('https://infirals.in/account/workspaces',{redirect:'error',signal:AbortSignal.timeout(12000)});
if(response.headers.get('x-infirals-release')!==sha||response.headers.get('x-infirals-workspace-policy')!=='own-articles-v1')throw Error('Restricted workspace code must be deployed before granting contributor access');
mkdirSync('output/qa/article-contributor-access',{recursive:true});
writeFileSync(`output/qa/article-contributor-access/before-${Date.now()}.json`,JSON.stringify(snapshot,null,2),{mode:0o600,flag:'wx'});
console.log(oracleOperatorSql(contributorProvisionSql(roster,roster.find(row=>row.username==='sblock').actor)));
