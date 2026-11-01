export const contributorRoster=[
  {username:'sblock',label:'Deepanshu Sahu (SBlock)',contributor:false},
  {username:'beastwyy',label:'Priyanshu Sahu (BEASTwyy)',contributor:false},
  {username:'darkyyy',label:'Piyush Raj (Darky)',contributor:true},
  {username:'rupesh_plays',label:'Rupesh Ankushwad (Rupesh Plays)',contributor:true},
];
export const quoteSql=value=>"'"+value.replaceAll("'","''")+"'";
export function contributorProvisionSql(roster,owner){
  const bindings=roster.map(row=>`insert into article_room.author_accounts(author_id,user_id,username) values(${quoteSql(row.authorId)},${quoteSql(row.actor)}::uuid,${quoteSql(row.username)}) on conflict(author_id) do update set user_id=excluded.user_id,username=excluded.username;`).join('\n');
  const grants=roster.filter(row=>row.contributor).map(row=>`insert into esports_studio.members(user_id,role) values(${quoteSql(row.actor)}::uuid,'article_editor') on conflict(user_id) do nothing;`).join('\n');
  return `begin;set local lock_timeout='5s';lock article_room.settings in share row exclusive mode;
select set_config('article_room.actor',${quoteSql(owner)},true);
${bindings}
update article_room.articles a set created_by=b.user_id from article_room.author_accounts b cross join article_room.settings s cross join lateral jsonb_array_elements(s.authors) author where s.id=1 and author->>'id'=b.author_id and a.created_by is null and (a.draft->>'author'=author->>'sourceName' or a.draft->>'author'=author->>'name' or a.draft->>'author'=(author->>'name'||case when coalesce(author->>'gamertag','')<>'' then ' ('||(author->>'gamertag')||')' else '' end) or coalesce(author->'aliases','[]'::jsonb)?(a.draft->>'author'));
${grants}
update article_room.settings set revision=revision+1 where id=1;
select json_build_object('linkedAuthors',(select count(*) from article_room.author_accounts),'contributors',(select json_agg(p.username) from esports_studio.members m join public.account_profiles p on p.user_id=m.user_id where m.role='article_editor'));
commit;`;
}
