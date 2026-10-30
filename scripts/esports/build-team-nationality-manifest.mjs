import {readFileSync,writeFileSync} from 'node:fs';
const inventory=JSON.parse(readFileSync('outputs/profile-404-poster/team-country-inventory.json','utf8'));
const sources={
 bmic:'https://www.esportsverse.live/tournaments/bgmi/battlegrounds-mobile-india-international-cup-2026',
 bgmiDomestic:'https://esports.battlegroundsmobileindia.com/rulebook.pdf',
 ffDomestic:'https://liquipedia.net/freefire/Free_Fire_MAX_India_Cup/2026/Spring',
 pel:'https://liquipedia.net/pubgmobile/Peacekeeper_Elite_League/2026/Spring',
 pmgo2:'https://esportsamaze.com/pubgm/tournaments/pubg-mobile-global-open-2026-season-2/teams',
 pmwc:'https://www.esportsverse.live/tournaments/pubg-mobile/pubg-mobile-world-cup-2026',
 pmgo1:'https://www.esportsverse.live/tournaments/pubg-mobile/pubg-mobile-global-open-2026-season-1',
 ffEwc:'https://www.esportsverse.live/tournaments/free-fire/free-fire-at-esports-world-cup-2026',
 ffSummer:'https://www.esportsverse.live/tournaments/free-fire/free-fire-max-asia-invitational-2026-summer',
 ffSpring:'https://community.iqoo.com/in/thread/154364',
 ffFall:'https://escharts.com/tournaments/free-fire/free-fire-max-asia-invitational-2026-fall',
 titan:'https://liquipedia.net/freefire/Titan_Esports_Club',
 pandora:'https://esports.ff.garena.co.id/tim/pandora-stars/ffns-2026-spring',
 krx:'https://esports.pubgmobile.kr/ko/teamsplayers/teams/3',
 pandum:'https://liquipedia.net/pubgmobile/Team_Pandum',
 fut:'https://liquipedia.net/pubgmobile/FUT_Esports',
};
const norm=s=>s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');
const known=new Map();
function group(game,code,names,source){for(const name of names.split('|')){const key=game+':'+norm(name);if(known.has(key)&&known.get(key).countryCode!==code)throw Error('Conflicting country '+name);known.set(key,{countryCode:code,source});}}
group('bgmi','KR','Nongshim RedForce|Dplus KIA|DRX|FOCUS|GAME PT','bmic');
group('bgmi','JP','Valor|REIGNITE|Versus|MAKING THE ROAD|KINOTROPE gaming','bmic');
group('pubgm','IQ','4K Esports|Ikurd Esports','pmgo2');
group('pubgm','PK','4thrives Esports|777 Esports|Loyalty First','pmgo2');
group('pubgm','SA','AlUla Club Esports|Geekay Esports|R8 Esports','pmgo2');
group('pubgm','MN','Aurora Gaming','pmwc');group('pubgm','MN','TheMongolz','pmgo2');
group('pubgm','GB','Hustler Crew','pmgo2');
group('pubgm','BR','RoW Esports|Alpha7 Esports|INFLUENCE RAGE','pmgo2');
group('pubgm','BR','FURIA Esports','pmwc');group('pubgm','BR','Loops Esports','pmgo1');
group('pubgm','TR','S2G Esports|ULF Esports|Selibon Esports|Buf Esports|Regnum Carya Esports','pmgo2');
group('pubgm','TR','Gaming Stars Esports|IDA Esports','pmwc');group('pubgm','TR','FUT Esports','fut');
group('pubgm','TH','Sharper Esports|Vampire Esports','pmgo2');group('pubgm','TH','eArena','pmwc');
group('pubgm','IN','Team SouL','bgmiDomestic');group('pubgm','IN','Godlike Esports|Orangutan','pmwc');
group('pubgm','US','Wolves Esports|Wolves','pmgo2');
group('pubgm','KG','TT Project','pmwc');group('pubgm','UZ','GOAT Team','pmwc');group('pubgm','UZ','Old Not','pmgo2');
group('pubgm','ID','BOOM Esports|Team Pandum|VOIN Esports','pmgo1');group('pubgm','ID','Bigetron by Vitality|AK Gold Esports|Alter Ego Ares','pmgo2');group('pubgm','ID','RRQ RYU|Team Vitality','pmwc');
group('pubgm','VN','Team Flash','pmwc');group('pubgm','NP','Horaa Esports|Trained to Kill','pmgo2');
group('pubgm','IQ','721 Esports','pmgo1');group('pubgm','AE','Nigma Galaxy','pmwc');group('pubgm','RO','The Vicious','pmgo2');
group('pubgm','UA','Boars Gaming','pmgo1');group('pubgm','UA','Team Next','pmgo2');
group('pubgm','EG','ETSH Esports','pmwc');group('pubgm','RU','Royall Esports','pmgo2');group('pubgm','ZA','18 Esports','pmgo2');group('pubgm','ZA','XForce Rejects','pmwc');
group('pubgm','MA','Cryptics','pmgo2');group('pubgm','KR','Nongshim Redforce|Dplus|Kiwoom DRX','bmic');group('pubgm','KR','KRX','krx');group('pubgm','MM','Yangon Galacticos','pmwc');group('pubgm','CN','AG.AL International','pmwc');group('pubgm','JP','DOPENESS','pmwc');
group('ffmax','MX','LYON|GunDynasty','ffEwc');group('ffmax','BR','LOUD|Fluxo W7M|MIBR.LOS','ffEwc');
group('ffmax','TH','AG.AL International|Twisted Minds|Team Falcons|Buriram United Esports','ffEwc');
group('ffmax','ID','RRQ Kazu|EVOS Divine|Team Vitality','ffEwc');group('ffmax','ID','Bigetron by Vitality','ffFall');group('ffmax','ID','Dewa United Horus','ffSpring');group('ffmax','ID','Pandora Stars','pandora');
group('ffmax','VN','Team Secret','ffEwc');group('ffmax','VN','Gow|P Esports','ffFall');
group('ffmax','MY','Aurora Gaming','ffEwc');group('ffmax','MY','Team Vamos','ffFall');group('ffmax','MY','Expand|Eastern Wolves Gangz','ffSpring');group('ffmax','MY','Maqna Esports Club','ffSummer');
group('ffmax','NP','DRS GAMING','ffEwc');group('ffmax','NP','Horaa Esports','ffFall');
group('ffmax','BD','Titan Esports Club','titan');group('ffmax','BD','Straw Hats Esports','ffEwc');group('ffmax','BD','Team Infinity|Team Rage','ffFall');group('ffmax','BD','Extreme Ex|Team 2XD','ffSpring');group('ffmax','BD','Bangla Unity','ffSummer');
group('ffmax','SA','Al Ahli Esports','ffEwc');group('ffmax','PK','DP Dominators','ffEwc');group('ffmax','PK','Total Winner Esports|Hotshot Esports','ffSummer');
group('ffmax','US','MÍA Corp','ffEwc');group('ffmax','ZA','ParadoX Gaming','ffEwc');group('ffmax','TH','Team Akkee|Titanic','ffSpring');
group('ffmax','IN','S8UL Esports|Team Apex Gaming|Total Gaming eSports','ffEwc');group('ffmax','IN','NXT Esports|AUTOBOTZ ESPORTS','ffSpring');
const entries=[],unresolved=[];
for(const team of inventory.teams){let found=known.get(team.game+':'+norm(team.name));
 if(!found&&team.game==='bgmi'&&team.events.some(id=>['bgis-2026','bgms-2026','bmps-2026','bmsd-2026'].includes(id)))found={countryCode:'IN',source:'bgmiDomestic'};
 if(!found&&team.game==='ffmax'&&team.events.some(id=>id.startsWith('ffmic-2026')))found={countryCode:'IN',source:'ffDomestic'};
 if(!found&&team.game==='pubgm'&&team.events.some(id=>id.startsWith('pel-2026')))found={countryCode:'CN',source:'pel'};
 if(found)entries.push({game:team.game,name:team.name,countryCode:found.countryCode,source:sources[found.source]});else unresolved.push({game:team.game,name:team.name,events:team.events});
}
writeFileSync('scripts/esports/data/team-nationalities-20261029.json',JSON.stringify({verifiedOn:'2026-10-29',meaning:'Country represented by the game-specific event team, not the parent organization headquarters or every player citizenship.',entries,unresolved},null,2));
console.log(JSON.stringify({verified:entries.length,unresolved},null,2));
