// Mobile editions remain distinct from similarly named PC games.
/** @type {[string,string,string,string[]][]} */
const titles=[
 ['minecraft-pocket','Minecraft: Pocket Edition','Sandbox',['mcpe','minecraft pe','minecraft pocket edition']],
 ['bgmi','Battlegrounds Mobile India','FPS',['bgmi','battleground mobile india']],
 ['pubg-mobile','PUBG Mobile','FPS',['pubgm']],
 ['cod-mobile','Call of Duty: Mobile','FPS',['codm','cod mobile']],
 ['free-fire','Garena Free Fire','Shooter',['freefire','gff','ff']],
 ['free-fire-max','Free Fire MAX','Shooter',['ffmax','ff max']],
 ['clash-of-clans','Clash of Clans','Strategy',['coc']],
 ['clash-royale','Clash Royale','Strategy',[]],
 ['brawl-stars','Brawl Stars','Shooter',[]],
 ['mobile-legends','Mobile Legends: Bang Bang','MOBA',['mlbb']],
 ['genshin-impact','Genshin Impact','RPG',[]],
 ['honkai-star-rail','Honkai: Star Rail','RPG',['hsr']],
 ['pokemon-unite','Pokémon UNITE','MOBA',['pokemon unite']]
];
export const mobileGames=titles.map(([slug,name,category,aliases])=>({id:'mobile-'+slug,name,category,categories:[category],genre:category,description:'',art:'/assets/profile-design/games/game-placeholder.svg',icon:'/assets/profile-design/games/game-placeholder.svg',ranked:false,rankSystem:category==='FPS'?'steam-unranked':'',provider:'manual',storeUrl:'',isFree:false,mobile:true,aliases,...(slug==='minecraft-pocket'?{art:'/assets/landing/services/minecraft.webp',icon:'/assets/profile-design/games/minecraft-pocket-icon.jpg',categories:['Sandbox','Survival'],genre:'Sandbox · Survival'}:{})}));
export function isMobileGame(game){if(game?.platformOverride)return game.platformOverride==="mobile";if(game?.id==="minecraft"||game?.name?.trim().toLowerCase()==="minecraft")return false;return Boolean(game?.mobile===true||mobileGames.some(item=>item.id===game?.id||item.name.toLowerCase()===game?.name?.toLowerCase())||game?.platforms?.some(item=>/^(android|ios)$/i.test(item.platform?.slug??item.slug??item.platform?.name??item.name??'')));}
