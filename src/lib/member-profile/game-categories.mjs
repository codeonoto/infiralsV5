// Provider-neutral category labels. Missing metadata is not evidence of Action/FPS.
const aliases={
  fps:'FPS','first person shooter':'FPS','first person shooters':'FPS',
  souls:'Souls','souls like':'Souls',soulslike:'Souls',sandbox:'Sandbox',survival:'Survival',
  horror:'Horror','survival horror':'Horror',platformer:'Platformer',platformers:'Platformer','2d platformer':'Platformer','3d platformer':'Platformer',
  fighting:'Fighting','fighting games':'Fighting',puzzle:'Puzzle',racing:'Racing',sports:'Sports',
  strategy:'Strategy','real time strategy':'Strategy','turn based strategy':'Strategy',rts:'Strategy',
  rpg:'RPG','role playing games rpg':'RPG','role playing games':'RPG','role playing':'RPG','action rpg':'RPG',
  simulation:'Simulation',simulator:'Simulation',adventure:'Adventure',action:'Action',shooter:'Shooter',
  casual:'Casual',indie:'Indie',arcade:'Arcade',moba:'MOBA',
  'massively multiplayer':'MMO','massively multiplayer online':'MMO',mmo:'MMO',mmorpg:'MMORPG',
  'battle royale':'Battle Royale',rhythm:'Rhythm',music:'Rhythm','visual novel':'Visual Novel',
  'card game':'Card Game',card:'Card Game',board:'Board Game','board games':'Board Game',
  'family games':'Family',family:'Family',educational:'Educational',educacion:'Educational',
  'tower defense':'Tower Defense',roguelike:'Roguelike','rogue like':'Roguelike',roguelite:'Roguelite',
  'open world':'Open World',stealth:'Stealth',aaa:'AAA',utilities:'Utilities',utility:'Utilities',software:'Software','animation modeling':'Animation & Modeling','design illustration':'Design & Illustration','photo editing':'Photo Editing','video production':'Video Production',education:'Educational',
};
const key=value=>value.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function needsCategoryCheck(game){return /^(others?|uncategorized|unknown)$/i.test(game.category??'')||!game.category;}
export const steamTagCategories={1663:'FPS',1664:'Puzzle',29482:'Souls',1718:'MOBA',122:'RPG',9:'Strategy',19:'Action',21:'Adventure',599:'Simulation',699:'Racing',701:'Sports',492:'Indie',1774:'Shooter',3810:'Sandbox',1662:'Survival'};
export const gameCategoryNames=['FPS','Souls','Sandbox','Survival','Horror','MOBA','Battle Royale','Platformer','Fighting','Roguelike','Roguelite','Puzzle','Racing','Sports','Strategy','RPG','Simulation','Shooter','Adventure','Action','Rhythm','Visual Novel','Card Game','Board Game','Tower Defense','MMORPG','MMO','Casual','Arcade','Indie','AAA','Open World','Stealth','Family','Educational','Utilities','Software','Animation & Modeling','Design & Illustration','Photo Editing','Video Production','Uncategorized'];

export function categoryLabels(values) {
  return [...new Set(values.filter(value=>typeof value==='string').map(value=>aliases[key(value)]??value.trim()).filter(value=>value&&!/^(others?|unknown|uncategorized)$/i.test(value)))];
}
export function providerCategories(items) {
  return categoryLabels(items.flatMap(item=>typeof item==='string'?[item]:[item.slug,item.name]).filter(value=>typeof value==='string'&&aliases[key(value)]));
}
export function classifyCategories(values) {
  const categories=categoryLabels(values);
  // Specific gameplay categories outrank broad production/marketing labels.
  return gameCategoryNames.find(category=>categories.includes(category))??categories[0]??'Uncategorized';
}
function sportsSeries(name='') {
  return /^(?:(?:ea sports )?(?:fifa|fc)\s*(?:\d{2}|20\d{2})\b|(?:(?:don bradman|ashes|brian lara|international) )?cricket(?:\s+(?:\d{2}|20\d{2}))\b|ashes cricket\b)/i.test(name.replace(/[™®©]/g,'').trim());
}
export function normalizeGameCategories(game) {
  const values=categoryLabels([game.category,...(game.categories??[]),...(game.genre??'').split(/\s*[·|]\s*/)]);
  const cleanGenre=/^(others?|unknown|uncategorized)$/i.test(game.genre??'')?values.join(' · '):game.genre;
  if(!/^(others?|unknown|uncategorized)$/i.test(game.category??''))return {...game,categories:values,genre:cleanGenre};
  // Existing non-FPS records keep their completion contract. New provider lookups
  // handle an FPS reclassification with a distinct catalog ID.
  const detected=classifyCategories(values.filter(value=>value!=='FPS'));
  const category=detected==='Uncategorized'&&sportsSeries(game.name)?'Sports':detected;
  return {...game,category,categories:categoryLabels([category,...values]),genre:cleanGenre,...(category!==detected?{categorySource:'series'}:{})};
}
