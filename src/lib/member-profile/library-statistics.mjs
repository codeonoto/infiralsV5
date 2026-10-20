import {recordUsesRank} from './game-rank-system.mjs';
import {gameCategories} from './game-catalog.mjs';

/** Each game and its full playtime contribute once to every assigned category. */
export function categoryRadarStatistics(records,resolveGame) {
  const totals=new Map();
  for(const record of records) {
    const game=resolveGame(record);if(!game)continue;
    const hours=typeof record.hours==='number'&&Number.isFinite(record.hours)&&record.hours>=0?record.hours:0;
    for(const category of gameCategories(game)) {
      const total=totals.get(category)??{category,games:0,hours:0};
      total.games++;total.hours+=hours;totals.set(category,total);
    }
  }
  return [...totals.values()];
}
/** Equal weight per available game; unreported statistics never become fabricated zeros. */
export function rankCompletion(rank,options) {
  if(!rank?.trim())return null;
  if(/^unranked$/i.test(rank.trim()))return 0;
  const ladder=options.filter(option=>!/^unranked$/i.test(option.name));
  const index=ladder.findIndex(option=>option.name.toLowerCase()===rank.trim().toLowerCase());
  if(index<0||ladder.length<2)return null;
  return index/(ladder.length-1)*100;
}
export function libraryStatistics(records,resolveGame,rankOptions) {
  let totalHours=0,hourCount=0,progressTotal=0,progressCount=0;
  const samples=[];
  for(const record of records) {
    const game=resolveGame(record);if(!game)continue;
    const hours=typeof record.hours==='number'&&Number.isFinite(record.hours)&&record.hours>=0?record.hours:null;
    const completion=recordUsesRank(record,game)?rankCompletion(record.rank,rankOptions(game)):record.completion;
    const progress=typeof completion==='number'&&Number.isFinite(completion)?Math.max(0,Math.min(100,completion)):null;
    if(hours===null&&progress===null)continue;
    if(hours!==null){totalHours+=hours;hourCount++;}
    if(progress!==null){progressTotal+=progress;progressCount++;}
    samples.push({record,hours,completion:progress});
  }
  return {totalHours:hourCount?totalHours:null,averageHours:hourCount?totalHours/hourCount:null,averageCompletion:progressCount?progressTotal/progressCount:null,samples};
}

/** Scale to the displayed data so the largest playtime stays visibly highest. */
export function playtimeGraphScale(values) {
  const highest=Math.max(0,...values.filter(value=>typeof value==='number'&&Number.isFinite(value)&&value>=0));
  return Math.max(1,highest);
}
export function libraryGraphY(value,scale) {
  const fraction=Number.isFinite(value)&&scale>0?Math.max(0,Math.min(1,value/scale)):0;
  return 47-fraction*35;
}

/** The green rings complete at 900 hours / 90%; milestone colors are independent. */
export function metricRingFill(value,kind) {
  if(typeof value!=='number'||!Number.isFinite(value)||value<0)return null;
  return Math.min(100,value/(kind==='hours'?900:90)*100);
}
