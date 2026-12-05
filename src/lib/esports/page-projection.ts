import type {PreviewData,GameId,EsportsView} from './types';
import { competitionCardPodium, eventSmashResult } from './event-podium';
/** The navigation only needs to know which games have rankings. */
export function esportsShellData(data:Pick<PreviewData,'rankings'>):PreviewData{
 return {events:[],archive:[],standings:[],
  rankings:data.rankings?.filter(b=>b.rows.length).map(b=>({...b,rows:b.rows.slice(0,1)})),
 };
}
export function esportsRouteData(data:PreviewData,game:GameId,view:EsportsView):PreviewData{
 const listings=['live','ongoing','past'].includes(view);
 return {competitions:listings?data.competitions?.filter(r=>r.game===game).map(r=>({...r,cardPodium:competitionCardPodium(r.published),teamCount:r.teamCount ?? r.published.teams?.length,published:{...r.published,teams:[],podium:undefined,series:[],brMatches:[],standings:[],stages:[],evidence:[],statistics:[],teamStatistics:[],matchStandings:[],fixtures:[],broadcasts:[]}})):[],events:data.events.filter(e=>e.game===game),archive:[],standings:[],
  completedEvents:listings?data.completedEvents?.filter(e=>e.game===game).map(e=>{
    const smash=eventSmashResult(e);
    const smashRule=smash?.championTeamId?{...e.checkpoint.smashRule,enabled:true,threshold:smash.threshold??undefined,championTeamId:smash.championTeamId}:e.checkpoint.smashRule;
    return {...e,archive:undefined,sourceCoverage:undefined,news:undefined,awards:[],honoraryAwards:[],teamAwards:[],checkpoint:{...e.checkpoint,smashRule,teams:e.checkpoint.teams.map(team=>({...team,roster:undefined})),matches:[],pastDays:[],broadcasts:[],broadcastLinks:[],qualificationStages:[]}};
  }):[],
  scheduledEvents:listings||view==='calendar'?data.scheduledEvents?.filter(e=>e.game===game).map(e=>({...e,overview:undefined,formatNotes:undefined,sources:[],trailers:undefined})):[],
  rankings:view==='rankings'?data.rankings?.filter(b=>b.game===game):[],
  news:view==='news'?{[game]:data.news?.[game]??[]}:{},
  liveFeeds:view==='live'||view==='ongoing'||view==='event'?{[game]:data.liveFeeds?.[game]}:{},pubgmFeed:undefined,
 };
}
