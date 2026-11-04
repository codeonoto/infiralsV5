import type { archivePlayerStats, archiveStandings } from "./event-archive";

type PlayerRow = ReturnType<typeof archivePlayerStats>[number];
type TeamRow = ReturnType<typeof archiveStandings>[number];
export type StatisticsSort<Key extends string> = { key: Key; direction: "asc" | "desc" };

export const playerStatisticsColumns = [
  {key:"rank",label:"#",width:64},{key:"name",label:"Player",width:180},{key:"team",label:"Team",width:240},
  {key:"played",label:"MP",width:76},{key:"finish",label:"Finish",width:86},{key:"average",label:"Avg",width:86},
  {key:"max",label:"Max",width:86},{key:"zero",label:"0 finishes",width:100},{key:"fivePlus",label:"5+ finishes",width:110},
  {key:"contribution",label:"Contribution",width:130},
] as const;
export const teamStatisticsColumns = [
  {key:"rank",label:"#",width:64},{key:"team",label:"Team",width:240},{key:"played",label:"MP",width:76},
  {key:"wins",label:"WWCD",width:90},{key:"finish",label:"Finish",width:86},{key:"position",label:"Position",width:100},
  {key:"total",label:"Total",width:96},{key:"winRate",label:"Win %",width:90},
  {key:"averageFinish",label:"Avg finish",width:108},{key:"averagePlace",label:"Avg place",width:108},
] as const;
export type PlayerStatisticsKey = typeof playerStatisticsColumns[number]["key"];
export type TeamStatisticsKey = typeof teamStatisticsColumns[number]["key"];

export function nextStatisticsSort<Key extends string>(current: StatisticsSort<Key>, key: Key): StatisticsSort<Key> {
  return {key,direction:current.key===key?(current.direction==="asc"?"desc":"asc"):["rank","name","team"].includes(key)?"asc":"desc"};
}

function compareValues(a: string | number | null, b: string | number | null, direction: "asc" | "desc") {
  // Unavailable values stay last in either direction.
  if(a===null)return b===null?0:1;
  if(b===null)return -1;
  const order=typeof a==="string"&&typeof b==="string"?a.localeCompare(b,"en",{sensitivity:"base",numeric:true}):Number(a)-Number(b);
  return direction==="asc"?order:-order;
}

export function sortPlayerStatistics<Row extends PlayerRow>(rows: Row[], sort: StatisticsSort<PlayerStatisticsKey>) {
  const value=(row:PlayerRow)=>sort.key==="team"?row.team.name:row[sort.key];
  return [...rows].sort((a,b)=>compareValues(value(a),value(b),sort.direction)||a.rank-b.rank);
}

export function sortTeamStatistics<Row extends TeamRow>(rows: Row[], sort: StatisticsSort<TeamStatisticsKey>) {
  const value=(row:TeamRow)=>{
    switch(sort.key){
      case "team": return row.team.name;
      case "winRate": return row.played?row.wins/row.played:null;
      case "averageFinish": return row.played?row.finish/row.played:null;
      case "averagePlace": return row.played&&row.placementSum!==null?row.placementSum/row.played:null;
      default: return row[sort.key];
    }
  };
  return [...rows].sort((a,b)=>compareValues(value(a),value(b),sort.direction)||(a.rank??Infinity)-(b.rank??Infinity)||a.team.name.localeCompare(b.team.name));
}

/** Metric leaders are ranked before search/pagination, independently of display direction. */
export function rankPlayerStatistics(rows: PlayerRow[], key: PlayerStatisticsKey) {
  const textual=key==="name"||key==="team";
  const ordered=sortPlayerStatistics(rows,{key,direction:key==="rank"||key==="zero"?"asc":"desc"});
  const ranks=new Map(ordered.filter(row=>key==="team"||row[key]!==null).map((row,index)=>[row.id,index+1]));
  return rows.map(row=>({...row,statisticsRank:textual?row.rank:ranks.get(row.id)??null,medalRank:!textual&&(ranks.get(row.id)??Infinity)<=3?ranks.get(row.id):undefined}));
}

export function rankTeamStatistics(rows: TeamRow[], key: TeamStatisticsKey) {
  const ordered=sortTeamStatistics(rows,{key,direction:key==="rank"||key==="averagePlace"?"asc":"desc"});
  const ranks=new Map(ordered.filter(row=>key==="rank"?row.rank!==null:key==="total"?row.total!==null:true).map((row,index)=>[row.teamId,index+1]));
  return rows.map(row=>({...row,statisticsRank:key==="team"?row.rank:ranks.get(row.teamId)??null,medalRank:key!=="team"&&(ranks.get(row.teamId)??Infinity)<=3?ranks.get(row.teamId):undefined}));
}
