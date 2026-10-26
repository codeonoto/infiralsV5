import 'server-only';
import {ProfileError} from './errors.mjs';
import {defaultProfileAvatar} from '../profile-avatar.mjs';
import {createHash} from 'node:crypto';

const buckets=new Map();
export function admitPublicSearch(request,now=Date.now()) {
  const address=(request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()||'unknown').slice(0,128);
  const key=createHash('sha256').update(address).digest('hex');
  for(const [id,bucket] of buckets)if(bucket.until<=now)buckets.delete(id);
  const bucket=buckets.get(key)??{until:now+60000,count:0};
  if(bucket.count>=40 || !buckets.has(key)&&buckets.size>=2048)throw new ProfileError('RATE_LIMITED');
  bucket.count++;buckets.set(key,bucket);
}

export function searchText(value) {
  return value.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
}

export function publicSearchInput(value) {
  if (typeof value !== 'string' || value.length > 64 || /[\p{Cc}\p{Cs}]/u.test(value)) throw new ProfileError('FIELD_INVALID');
  return value.trim().replace(/^@/,'');
}

// Adjacent swapped letters count as one typo, alongside missing/extra letters.
export function spellingDistance(a,b) {
  const rows=Array.from({length:a.length+1},(_,i)=>[i]);
  for(let j=1;j<=b.length;j++)rows[0][j]=j;
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
    rows[i][j]=Math.min(rows[i-1][j]+1,rows[i][j-1]+1,rows[i-1][j-1]+Number(a[i-1]!==b[j-1]));
    if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])rows[i][j]=Math.min(rows[i][j],rows[i-2][j-2]+1);
  }
  return rows[a.length][b.length];
}

export function profileMatchScore(user,query) {
  const q=searchText(query);
  if(!q)return 0;
  let best=0;
  for(const [index,field] of [user.username,user.displayName,...user.displayName.split(/\s+/)].entries()){
    const text=searchText(field),weight=index===0?2:0;
    if(text===q)best=Math.max(best,100+weight);
    else if(text.startsWith(q))best=Math.max(best,90+weight);
    else if(text.includes(q))best=Math.max(best,80+weight);
    else if(q.length>=3){
      const distance=Math.min(spellingDistance(q,text),spellingDistance(q,text.slice(0,q.length)));
      if(distance<=(q.length>=7?2:1))best=Math.max(best,65-distance*5+weight);
    }
  }
  return best;
}

export async function searchPublicProfiles(repository,subject,input) {
  const query=publicSearchInput(input),q=searchText(query);
  if(query&&!q)return {users:[]};
  const size=q.length<=4?1:2;
  const grams=[...new Set(Array.from({length:Math.max(0,q.length-size+1)},(_,i)=>q.slice(i,i+size)))];
  return repository.transaction(subject,'service_role',async db=>{
    await db.query("set local statement_timeout='2500ms'");
    // The saved overview supplies public search text, never private identity fields.
    // Rank a bounded shortlist BEFORE the metered public projection is called.
    const {rows}=await db.query(`with candidates as (
      select a.user_id,a.username,o.dto->>'displayName' as "displayName",coalesce(progress.xp,0) xp,
        regexp_replace(lower(a.username||' '||coalesce(o.dto->>'displayName','')),'[^[:alnum:]]','','g') as term
      from public.account_profiles a join member_profile.overviews o on o.owner_id=a.user_id
        join member_profile.state s on s.owner_id=a.user_id
        left join (select owner_id,sum(xp)::bigint xp from member_profile.xp_events group by owner_id) progress on progress.owner_id=a.user_id
      where s.available and s.profile_revision>0
        and lower(a.username)<>'onototesting'
        and not exists(select 1 from member_profile.blocks b where (b.owner_id=$3::uuid and b.target_id=a.user_id) or (b.target_id=$3::uuid and b.owner_id=a.user_id))
    ) select user_id,username,"displayName",xp from candidates
      where $1='' or position($1 in term)>0 or exists(select 1 from unnest($2::text[]) g where position(g in term)>0)
      order by case when $1='' then xp else 0 end desc,
        case when lower(username)=$1 then 0 when starts_with(lower(username),$1) then 1
        when position($1 in term)>0 then 2 else 3 end,
        (select count(*) from unnest($2::text[]) g where position(g in term)>0) desc,xp desc,username
      limit 80`,[q,grams,subject]);
    const ranked=rows.map(row=>({username:row.username,displayName:row.displayName||row.username}))
      .map(user=>({user,score:profileMatchScore(user,query),xp:Number(rows.find(row=>row.username===user.username).xp)})).filter(item=>!q||item.score>0)
      .sort((a,b)=>b.score-a.score||b.xp-a.xp||a.user.username.localeCompare(b.user.username));
    if(!ranked.length)return {users:[]};
    // Gate EVERY returned candidate through the existing visibility/block checks.
    // The volatile projection is evaluated once per examined row, stopping at five.
    // No shared result cache: visibility depends on the requesting viewer.
    const visible=await db.query(`select username,dto->>'displayName' as "displayName",dto->>'avatarURL' as "avatarURL"
      from (select username,public.get_member_overview(username) dto
        from unnest($1::text[]) with ordinality names(username,position) order by position) checked
      where dto is not null limit 5`,[ranked.map(item=>item.user.username)]);
    return {users:visible.rows.map(row=>({username:row.username,displayName:row.displayName||row.username,
      avatarURL:row.avatarURL||defaultProfileAvatar(rows.find(item=>item.username===row.username).user_id)}))};
  });
}
