import catalog from '../../content/profile-regions.json' with {type:'json'};
const normalize=value=>value.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const allowed=new Set(catalog);
const aliases={mp:'Madhya Pradesh, India',up:'Uttar Pradesh, India',mh:'Maharashtra, India',tn:'Tamil Nadu, India',ap:'Andhra Pradesh, India',uk:'Uttarakhand, India',wb:'West Bengal, India',hp:'Himachal Pradesh, India'};
const index=catalog.map(label=>({label,search:normalize(label),name:normalize(label.split(',')[0])}));
export function validRegion(value){return value===''||allowed.has(value);}
export function searchRegions(value){
  if(typeof value!=='string'||value.length>160)return [];
  const q=normalize(value);if(q.length<2)return [];
  const alias=aliases[q];
  return index.map(row=>{
    const score=row.label===alias?1000:row.search===q?900:row.name===q?800:row.name.startsWith(q)?600:row.search.startsWith(q)?500:row.search.includes(q)?300:row.name.length>=3&&(' '+q+' ').includes(' '+row.name+' ')?200:0;
    return {label:row.label,score};
  }).filter(row=>row.score).sort((a,b)=>b.score-a.score||a.label.localeCompare(b.label)).slice(0,12).map(row=>row.label);
}
