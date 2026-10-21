/** Back-to-front order from the owner's approved poster reference. */
export const posterLayerDefaults = {
  music: { name: 'Music', x: 51, y: 952.2, width: 440, height: 192, rotation: 2, opacity: 92 },
  stats: { name: 'Stats', x: 47, y: 806.2, width: 310, height: 156, rotation: -10, opacity: 92 },
  activities: { name: 'Game activities', x: 541.7, y: 245.8, width: 326, height: 294, rotation: -7, opacity: 77 },
  favourites: { name: 'Favourite games', x: 35, y: 226, width: 342, height: 576, rotation: -3, opacity: 92 },
  levels: { name: 'Levels', x: 669.4, y: 884.7, width: 188, height: 246, rotation: 5, opacity: 92 },
  character: { name: 'Character', x: 167.4, y: 135.3, width: 642, height: 1160, rotation: 0, opacity: 92 },
  socials: { name: 'Social profiles', x: 561.9, y: 559.6, width: 326, height: 302, rotation: 3, opacity: 92 },
  identity: { name: 'Name and bio', x: 326.4, y: 861, width: 354, height: 180, rotation: -1, opacity: 100 },
  connections: { name: 'Connections', x: 822, y: 166, width: 62, height: 654, rotation: 0, opacity: 92 },
};
const legacySizes = { favourites: [300,576], music: [402,174], character: [642,1160], stats: [274,144], activities: [299,286], levels: [176,229], identity: [320,174], socials: [253,229] };
const exact = (v, keys) => v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === keys.length && Object.keys(v).every(k => keys.includes(k));
export function defaultPosterLayout() {
  return { version: 5, theme: 'inherit', gradient: null, patternOpacity: 9, layers: Object.entries(posterLayerDefaults).map(([id, { x, y, rotation, opacity }]) => ({ id, x, y, rotation, locked: false, opacity, hidden: false })) };
}
/** Render and pointer handles share the same account-dependent card bounds. */
export function posterFavouritesSize(count) {
  return { width: posterLayerDefaults.favourites.width, height: 72 + Math.max(1, Math.min(6, Math.trunc(count) || 1)) * 84 };
}
export function posterSocialSize(count) {
  return { width: count === 1 ? 240 : 326, height: count > 2 ? 302 : 185 };
}
export function posterConnectionsSize(count) {
  return { width: 62, height: 24 + 42 * Math.max(1, count) };
}
export function posterAppearance(appearance, layout) {
  return { ...appearance, mode: layout.theme === 'inherit' ? appearance.mode : layout.theme, ...(layout.gradient ?? {}) };
}
export function randomPosterGradient(mode, current) {
  const pairs = mode === 'dark'
    ? [['#252b27','#41412e'],['#242638','#40314b'],['#203531','#343c27'],['#183342','#3e304b'],['#392c38','#53422c']]
    : [['#f1f1ed','#f9edbd'],['#ece8f6','#d1dded'],['#e5eddd','#f1e4c5'],['#f4dfd3','#e9e1ec'],['#dcebea','#e8e5c7'],['#ebdcf3','#c9dce9'],['#b9e0df','#e8d9ba']];
  const choices = pairs.filter(([a,b]) => a !== current.start.toLowerCase() || b !== current.end.toLowerCase());
  const [start,end] = choices[Math.floor(Math.random() * choices.length)];
  return { start, end };
}
export function posterPosition(id, x, y, rotation) {
  const { width, height } = posterLayerDefaults[id];
  const round = n => Math.sign(n) * Math.round(Math.abs(n) * 10) / 10;
  return { x: Math.min(Math.floor((900 - width / 4) * 10) / 10, Math.max(Math.ceil(-width * .75 * 10) / 10, round(x))), y: Math.min(Math.floor((1200 - height / 4) * 10) / 10, Math.max(80, round(y))), rotation: round(Math.min(45, Math.max(-45, rotation))) };
}
/** Strict allowlist for both saving and public capture; no arbitrary CSS/URLs. */
export function parsePosterLayout(value) {
  if (value == null) return null;
  const version = value.version, legacy = version === 1, previous = version === 2, current = version === 4 || version === 5;
  const keys = legacy ? ['version','layers'] : previous ? ['version','theme','layers'] : current ? ['version','theme','patternOpacity','gradient','layers'] : ['version','theme','patternOpacity','layers'];
  if (!exact(value, keys) || ![1,2,3,4,5].includes(version) || !legacy && !['inherit','light','dark'].includes(value.theme) || version >= 3 && (!Number.isFinite(value.patternOpacity) || value.patternOpacity < 0 || value.patternOpacity > 100) || !Array.isArray(value.layers) || value.layers.length !== (version === 5 ? 9 : 8)) throw new TypeError('Invalid poster layout');
  let gradient = null;
  if (current && value.gradient !== null) {
    if (!exact(value.gradient, ['start','end']) || ![value.gradient.start,value.gradient.end].every(color => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color))) throw new TypeError('Invalid poster gradient');
    gradient = { start: value.gradient.start.toLowerCase(), end: value.gradient.end.toLowerCase() };
  }
  const seen = new Set();
  const layers = value.layers.map(layer => {
    const keys = legacy ? ['id','x','y','rotation'] : current ? ['id','x','y','rotation','locked','opacity','hidden'] : ['id','x','y','rotation','locked','opacity'];
    if (version === 5 && Object.hasOwn(layer, 'scale')) keys.push('scale');
    if (Object.hasOwn(layer, 'scale') && (version !== 5 || !Number.isFinite(layer.scale) || layer.scale < .6 || layer.scale > 1.4)) throw new TypeError('Invalid poster scale');
    if (!exact(layer, keys) || typeof layer.id !== 'string' || !Object.hasOwn(posterLayerDefaults, layer.id) || version < 5 && layer.id === 'connections' || seen.has(layer.id) || ![layer.x,layer.y,layer.rotation].every(Number.isFinite) || !legacy && (typeof layer.locked !== 'boolean' || !Number.isFinite(layer.opacity) || layer.opacity < 0 || layer.opacity > 100) || current && typeof layer.hidden !== 'boolean') throw new TypeError('Invalid poster layer');
    seen.add(layer.id);
    const [width,height] = legacy ? legacySizes[layer.id] : [posterLayerDefaults[layer.id].width, previous && layer.id === 'socials' ? 264 : posterLayerDefaults[layer.id].height];
    if (layer.x < -width * .75 || layer.x > 900 - width / 4 || layer.y < 80 || layer.y > 1200 - height / 4 || Math.abs(layer.rotation) > 45) throw new TypeError('Poster layer is out of bounds');
    const adjustedX = legacy && layer.x >= 0 && layer.x + width <= 900 ? Math.min(layer.x, 875 - posterLayerDefaults[layer.id].width) : layer.x;
    const adjustedY = (legacy || previous) && layer.id === 'socials' && layer.y + height <= 1200 ? Math.min(layer.y, 860) : layer.y;
    return { id: layer.id, ...posterPosition(layer.id, adjustedX, adjustedY, layer.rotation), locked: legacy ? false : layer.locked, opacity: legacy ? 92 : Math.round(layer.opacity), hidden: current ? layer.hidden : false, ...(Object.hasOwn(layer, 'scale') ? { scale: Math.round(layer.scale * 100) / 100 } : {}) };
  });
  if (version < 5) layers.push(defaultPosterLayout().layers.find(layer => layer.id === 'connections'));
  return { version: 5, theme: legacy ? 'inherit' : value.theme, gradient, patternOpacity: version < 3 ? 4 : Math.round(value.patternOpacity), layers };
}
export function resolvePosterLayout(value) {
  try { return parsePosterLayout(value) ?? defaultPosterLayout(); }
  catch { return defaultPosterLayout(); }
}
