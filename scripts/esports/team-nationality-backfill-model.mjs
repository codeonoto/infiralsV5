export const nationalityKey=(game,name)=>game+':'+name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');
export function nationalityMap(entries){
 const map=new Map();
 for(const entry of entries){const key=nationalityKey(entry.game,entry.name);if(!/^[A-Z]{2}$/.test(entry.countryCode)||!entry.source?.startsWith('https://'))throw Error('Invalid reviewed country entry');if(map.has(key)&&map.get(key)!==entry.countryCode)throw Error('Conflicting reviewed country entry');map.set(key,entry.countryCode);}
 return map;
}
export function backfillNationalityTree(value,game,map){
 let changes=0;const missing=new Set(),conflicts=new Set();
 function visit(node){
  if(!node||typeof node!=='object')return node;
  if(Array.isArray(node))return node.map(visit);
  const next=Object.fromEntries(Object.entries(node).map(([key,child])=>[key,visit(child)]));
  const name=typeof node.name==='string'?node.name:node.team;
  if(typeof node.id==='string'&&typeof name==='string'&&'logoSrc' in node&&('roster' in node||'played' in node||'seed' in node)){
   const country=map.get(nationalityKey(game,name));
   if(!node.countryCode){if(country){next.countryCode=country;changes++;}else missing.add(game+':'+name);}
   else if(country&&country!==node.countryCode)conflicts.add(game+':'+name);
  }
  return next;
 }
 return {value:visit(value),changes,missing:[...missing],conflicts:[...conflicts]};
}
export function withoutNationalities(value){
 if(!value||typeof value!=='object')return value;
 if(Array.isArray(value))return value.map(withoutNationalities);
 return Object.fromEntries(Object.entries(value).filter(([key])=>key!=='countryCode').map(([key,child])=>[key,withoutNationalities(child)]));
}
