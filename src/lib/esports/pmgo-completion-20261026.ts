import type { StudioDocument } from "./studio-model";

export const pmgoCompletionSources=[
 {label:"PMGO final results and awards · Inven Global press-release report",url:"https://www.invenglobal.com/articles/27710/wolves-esports-wins-pmgo-2026-season-2-with-match-12-chicken-dinner"},
 {label:"Total event earnings · Sportskeeda",url:"https://www.sportskeeda.com/esports/news-pmgo-2026-season-2-winner-mvp-prize-pool-distribution-summary"},
 {label:"Prize structure · TalkEsport",url:"https://www.talkesport.com/mobile-gaming/pmgo-2026-season-2-prize-pool-distribution-mvp/"},
 {label:"Final standings · eSportsAmaze",url:"https://esportsamaze.com/pubgm/tournaments/pubg-mobile-global-open-2026-season-2/standings"},
];

export function completePmgoDocument(input:StudioDocument):StudioDocument{
 if(input.event.id!=="pmgo-2026-s2")throw Error("PMGO_EVENT_REQUIRED");
 const d=structuredClone(input),event=d.event,archive=event.archive!;
 const final=archive.stages.find(stage=>stage.id===d.stageId);
 if(final?.baseline?.throughMatch!==12||final.smash?.championTeamId!=="pmgo-2026-s2-team-1331")throw Error("VERIFIED_FINAL_BASELINE_REQUIRED");
 const id=(value:number)=>{const key=`pmgo-2026-s2-team-${value}`;if(!archive.teams.some(team=>team.id===key))throw Error("MISSING_REGISTERED_TEAM");return key;};
 const prizes:[number,number][]=[[1331,60000],[1174,32000],[1493,35000],[299,26500],[1491,23500],[762,23000],[383,22000],[327,21500],[340,26500],[317,20000],[330,20000],[941,18000],[322,19000],[366,17000],[1419,13000],[382,12500],[1492,11000],[1490,11500],[320,11000],[325,10000],[300,7500],[1208,8500],[326,8500],[1647,6500],[1156,6500],[1503,8000],[1096,7500],[1494,5000],[1031,2500],[1495,2500],[332,2000],[298,2000]];
 if(prizes.reduce((total,[,amount])=>total+amount,0)!==500000)throw Error("PRIZE_TOTAL_MISMATCH");
 archive.teamPrizes=prizes.map(([team,amount],index)=>({id:`pmgo-2026-s2-prize-${team}`,rank:index+1,teamId:id(team),prizeInr:amount}));
 event.podium=prizes.slice(0,3).map(([team,amount],index)=>({...event.podium.find(place=>place.teamId===id(team)),id:`pmgo-2026-s2-podium-${index+1}`,rank:index+1 as 1|2|3,teamId:id(team),prizeInr:amount}));
 const winners:[string,string,number,string][]=[
  ["Grand Finals MVP","ALA",1493,"Recorded 23 eliminations across the 12 Grand Finals matches."],
  ["Best IGL","Satar",1174,"Named Best In-Game Leader at PMGO Season 2."],
  ["Eagle Eye","SkY",299,"Received the Eagle Eye award."],
  ["Grenade Master","Carrilho",340,"Received the Grenade Master award."],
  ["Field Medic","Zeta",317,"Received the Field Medic award."],
 ];
 event.awards=winners.map(([title,playerName,team,description],index)=>({...event.awards.find(award=>award.title===title),id:`pmgo-2026-s2-award-${index+1}`,title,playerName,teamId:id(team),description,scope:"Grand Finals",prizeInr:0,rewardLabel:"No cash prize reported"}));
 event.prizeCurrency="USD";event.prizePool="$500,000 USD";event.prizePoolInr=500000;event.teamPrizePoolInr=500000;event.awardPrizePoolInr=0;
 event.coverageNote="Wolves won the Smash title in Match 12 after becoming eligible before the deciding win. Prize amounts are reported total earnings across the Group Stage, Survival Stage and Grand Finals, not finals-only payouts. Individual award cash amounts remain unverified. Full per-match and player scorecards are available only where recorded.";
 archive.sources=[...new Map([...archive.sources,...pmgoCompletionSources].map(source=>[source.url,source])).values()];
 d.status="completed";delete event.status;d.liveUntil=null;if(d.liveFeed)d.liveFeed={...d.liveFeed,enabled:false,showLiveBadge:false};
 d.scheduleVerified=true;d.podiumVerified=true;d.awardsVerified=true;
 d.note="PMGO ended on 25 October after Match 12. Wolves won Smash with 68 points before the deciding win and finished on 86; AK Gold (94) and 4K (88) placed second and third. Wolves' title overrides points order; other ties use wins, placement and eliminations. Verified aggregate totals cover missing scorecards. Five award winners and 32 team payouts were checked; individual award cash values remain unverified. Owner artwork and extra teams are preserved.";
 return d;
}
