export function gameAccountProvider(game) {
  if(game.provider==='riot'||game.rankSystem==='valorant'||/valorant/i.test(game.name))return 'riot';
  if(/rainbow|ghost recon|far cry|xdefiant/i.test(game.name))return 'ubisoft';
  return game.provider==='steam'||/store\.steampowered\.com/.test(game.storeUrl??'')?'steam':game.provider;
}
export function normalizeGameEdition(game) {
  if(/^grand theft auto (v|5)$/i.test(game.name.trim()))return {...game,name:'Grand Theft Auto V Legacy',storeUrl:'https://store.steampowered.com/app/271590/'};
  return game;
}
