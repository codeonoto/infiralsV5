export function levelRequirement(level) {
  return level<5 ? 500 : level<10 ? 1000 : 2000;
}
export function levelProgress(xp=0) {
  const total=Number.isFinite(Number(xp)) ? Math.max(0,Math.floor(Number(xp))) : 0;
  const level=total<2500 ? Math.floor(total/500) : total<7500 ? 5+Math.floor((total-2500)/1000) : 10+Math.floor((total-7500)/2000);
  const threshold=level<5 ? level*500 : level<10 ? 2500+(level-5)*1000 : 7500+(level-10)*2000;
  const required=levelRequirement(level),earned=total-threshold;
  return {xp:total,level,fill:earned/required*100,remaining:required-earned};
}
export function levelThreshold(level) {
  return level<=5 ? level*500 : level<=10 ? 2500+(level-5)*1000 : 7500+(level-10)*2000;
}
export function progressExtras(rows,today) {
  const keys=new Set(rows.map(row=>row.reward_key));
  const names={displayName:'Display name',firstName:'First name',lastName:'Last name',bio:'Bio',pronouns:'Pronouns',location:'Location'};
  const missions=Object.entries(names).filter(([key])=>!keys.has('profile:'+key)).map(([key,title])=>({id:'profile:'+key,title,xp:100,section:'public-profile:profile'}));
  for(const [id,title,xp,section] of [['profile:complete','Complete profile',100,'public-profile:profile'],['character','Choose character',100,'public-profile:character'],['music','Add music',100,'public-profile:music']])if(!keys.has(id))missions.push({id,title,xp,section});
  const slots=Array.from({length:6},(_,i)=>i+1).filter(i=>!keys.has('favourite:'+i));
  if(slots.length)missions.push({id:'favourites',title:'Fill favourite slots',xp:slots.length*50,section:'public-profile:appearance'});
  for(const provider of ['discord','google','email'])if(!keys.has('signin:'+provider))missions.push({id:'signin:'+provider,title:'Add '+provider+' sign-in',xp:100,section:'account'});
  const labels={profile:'Profile details',games:'Game added',connections:'Connection added',verification:'Ownership verified',music:'Music added',favourites:'Favourite slot',signin:'Sign-in method',daily:'Daily claim'};
  return {today,claimDates:rows.filter(row=>row.category==='daily').map(row=>row.reward_key.slice(6)),missions,events:[...rows].reverse().map(row=>({title:row.reward_key==='profile:complete'?'Profile complete':row.category==='profile'&&row.reward_key.startsWith('profile:')?names[row.reward_key.slice(8)]??labels.profile:labels[row.category]??'XP reward',xp:row.xp,at:row.created_at}))};
}
export async function readProgress(db,owner,publicOnly=false) {
  const rows=(await db.query('select reward_key,category,xp,created_at from member_profile.xp_events where owner_id=$1 order by created_at,reward_key',[owner])).rows;
  const result=levelProgress(rows.reduce((sum,row)=>sum+row.xp,0));
  const categories=Object.fromEntries(['profile','games','connections','verification','music','favourites','signin','daily'].map(category=>[category,rows.filter(row=>row.category===category).reduce((sum,row)=>sum+row.xp,0)]));
  const achievements=[{id:'first',title:'First step',detail:'Earn your first XP',unlocked:result.xp>0},{id:'profile',title:'All about you',detail:'Complete all six profile details',unlocked:rows.some(row=>row.reward_key==='profile:complete')},{id:'collector',title:'Game collector',detail:'Add ten unique games',unlocked:rows.filter(row=>row.category==='games').length>=10},{id:'verified',title:'Connected',detail:'Verify a linked account',unlocked:categories.verification>0},{id:'regular',title:'Showing up',detail:'Claim on seven different days',unlocked:rows.filter(row=>row.category==='daily').length>=7},{id:'level',title:'Moving up',detail:'Reach INFIRALS level 1',unlocked:result.level>=1}];
  if(publicOnly)return {...result,unlocked:achievements.filter(item=>item.unlocked).length,achievementTotal:achievements.length};
  const today=(await db.query("select (now() at time zone 'Asia/Kolkata')::date::text today, ((date_trunc('day',now() at time zone 'Asia/Kolkata')+interval '1 day') at time zone 'Asia/Kolkata') next_reset")).rows[0];
  const dailyKeys=new Set(rows.filter(row=>row.category==='daily').map(row=>row.reward_key.slice(6)));
  const claimed=dailyKeys.has(today.today);let streak=0;
  const date=new Date(today.today+'T00:00:00Z');if(!claimed)date.setUTCDate(date.getUTCDate()-1);
  while(dailyKeys.has(date.toISOString().slice(0,10))){streak++;date.setUTCDate(date.getUTCDate()-1);}
  const history=(await db.query("select to_char(day,'DD Mon') label,coalesce(sum(e.xp),0)::int xp from generate_series((now() at time zone 'Asia/Kolkata')::date-6,(now() at time zone 'Asia/Kolkata')::date,interval '1 day') day left join member_profile.xp_events e on e.owner_id=$1 and (e.created_at at time zone 'Asia/Kolkata')::date=day::date group by day order by day",[owner])).rows;
  return {...result,...progressExtras(rows,today.today),categories,achievements,history,claimed,streak,nextReset:today.next_reset,claims:dailyKeys.size,rewards:rows.length};
}
