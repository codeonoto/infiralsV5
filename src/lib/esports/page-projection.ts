import type {PreviewData,GameId,EsportsView} from './types';
import {esportsSearchEntries} from './search';
/** Navigation gets search summaries, never full event checkpoints or news bodies. */
export function esportsShellData(data:PreviewData):PreviewData{
 return {events:[],archive:[],standings:[],searchEntries:esportsSearchEntries(data),
  rankings:data.rankings?.filter(b=>b.rows.length).map(b=>({...b,rows:b.rows.slice(0,1)})),
  scheduledEvents:data.scheduledEvents?.map(e=>({...e,overview:undefined,formatNotes:undefined,sources:[],trailers:undefined})),
 };
}
export function esportsRouteData(data:PreviewData,game:GameId,view:EsportsView):PreviewData{
 return {...data,competitions:data.competitions?.filter(r=>r.game===game),events:data.events.filter(e=>e.game===game),archive:[],standings:[],
  completedEvents:data.completedEvents?.filter(e=>e.game===game).map(e=>({...e,archive:undefined,news:undefined,awards:[],honoraryAwards:[],teamAwards:[],checkpoint:{...e.checkpoint,teams:e.checkpoint.teams.map(t=>({...t,roster:undefined})),matches:[],pastDays:[],broadcasts:[],broadcastLinks:[],qualificationStages:[]}})),
  scheduledEvents:data.scheduledEvents?.filter(e=>e.game===game),
  rankings:view==='rankings'?data.rankings?.filter(b=>b.game===game):[],
  news:view==='news'?{[game]:data.news?.[game]??[]}:{},
  liveFeeds:view==='live'||view==='ongoing'||view==='event'?{[game]:data.liveFeeds?.[game]}:{},pubgmFeed:undefined,
 };
}
