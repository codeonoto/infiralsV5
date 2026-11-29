import 'server-only';
import {withAutomationStore} from './automation-server';
import {publicStudioSnapshot} from './studio-server';

const indexes=new WeakMap<object,Set<string>>();
const mediaPath=/^\/dev\/esports-studio-media\/([a-f0-9]{64}\.(?:webp|png|jpg|svg))$/;
type CompetitionMediaRow={id:string;legacyId:string|null;media:string};
type CompetitionMediaOwner={id:string;legacyId:string|null};
let competitionMedia:{expiresAt:number;index:Promise<Map<string,CompetitionMediaOwner[]>>}|undefined;

function publishedCompetitionMedia(){
 if(competitionMedia&&competitionMedia.expiresAt>Date.now())return competitionMedia.index;
 const index=withAutomationStore(store=>{
  const rows=store.db.prepare(`
   SELECT id, json_extract(published, '$.legacyId') AS legacyId,
     json_extract(published, '$.media') AS media
   FROM events
   WHERE published IS NOT NULL
     AND json_extract(published, '$.supersededBy') IS NULL
     AND json_type(published, '$.media') = 'object'
  `).all() as CompetitionMediaRow[];
  const owners=new Map<string,CompetitionMediaOwner[]>();
  for(const {id,legacyId,media:raw} of rows){
   const media=JSON.parse(raw);
   const images=[media.logoSrc,media.bannerSrc,media.logoVariants?.light,media.logoVariants?.dark,...Object.values(media.teamLogos??{})];
   for(const src of images){
    const name=typeof src==='string'?mediaPath.exec(src)?.[1]:undefined;
    if(!name)continue;
    const matches=owners.get(name)??[];
    matches.push({id,legacyId});
    owners.set(name,matches);
   }
  }
  return owners;
 });
 const entry={expiresAt:Date.now()+5000,index};
 competitionMedia=entry;
 void index.catch(()=>{if(competitionMedia===entry)competitionMedia=undefined;});
 return index;
}

export async function isPublishedCompetitionMedia(asset:string){
 if(process.env.ESPORTS_AUTOMATION_ENABLED!=='true')return false;
 const [snapshot,index]=await Promise.all([publicStudioSnapshot(),publishedCompetitionMedia()]);
 const deleted=new Set(snapshot.deleted);
 return index.get(asset)?.some(({id,legacyId})=>!deleted.has(id)&&!(legacyId&&deleted.has(legacyId)))??false;
}

export async function publishedEsportsMediaNames(){
 const snapshot=await publicStudioSnapshot(),existing=indexes.get(snapshot);if(existing)return existing;
 const sources=[snapshot.catalog,...snapshot.published.map(r=>r.published.event),snapshot.rankings,snapshot.newsroom?.posts.filter(p=>!p.deleted).map(p=>p.published)];
 const names=new Set<string>();for(const match of JSON.stringify(sources).matchAll(/\/dev\/esports-studio-media\/([a-f0-9]{64}\.(?:webp|png|jpg|svg))/g))names.add(match[1]);
 indexes.set(snapshot,names);return names;
}
