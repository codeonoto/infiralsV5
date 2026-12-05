import 'server-only';
import {withAutomationStore} from './automation-server';
import {publicStudioSnapshot} from './studio-server';
import {competitionPublicAwards} from './competition-roster';

const indexes=new WeakMap<object,Set<string>>();
const mediaPath=/^\/dev\/esports-studio-media\/([a-f0-9]{64}\.(?:webp|png|jpg|svg))$/;
type CompetitionMediaRow={id:string;legacyId:string|null;media:string|null;awards:string|null};
type CompetitionMediaOwner={id:string;legacyId:string|null};
let competitionMedia:{expiresAt:number;index:Promise<Map<string,CompetitionMediaOwner[]>>}|undefined;
let sharedMedia:{expiresAt:number;names:Promise<Set<string>>}|undefined;

export async function isPublishedSharedEsportsMedia(asset:string){
 const {localPilotRepository}=await import('./staged-event-server');
 const repo=localPilotRepository();
 if(!repo)return false;
 if(!sharedMedia||sharedMedia.expiresAt<=Date.now()){
  const names=repo.publishedMediaDocuments().then(rows=>{
   const index=new Set<string>();
   for(const row of rows){
    const media=row.media;
    const urls=[media?.logoSrc,media?.bannerSrc,media?.bannerCardSrc,media?.logoVariants?.light,media?.logoVariants?.dark,
      ...Object.values(media?.teamLogos??{}),...competitionPublicAwards(row).map(award=>award.photoSrc),
      ...(row.podium??[]).flatMap(place=>[place.photoSrc,...(place.playerPhotos??[]).map(photo=>photo.src)])];
    for(const url of urls){const name=url&&mediaPath.exec(url)?.[1];if(name)index.add(name);}
   }
   return index;
  });
  const entry={expiresAt:Date.now()+5000,names};
  sharedMedia=entry;
  void names.catch(()=>{if(sharedMedia===entry)sharedMedia=undefined;});
 }
 return (await sharedMedia.names).has(asset);
}

function publishedCompetitionMedia(){
 if(competitionMedia&&competitionMedia.expiresAt>Date.now())return competitionMedia.index;
 const index=withAutomationStore(store=>{
  const rows=store.db.prepare(`
   SELECT id, json_extract(published, '$.legacyId') AS legacyId,
     json_extract(published, '$.media') AS media, json_extract(published, '$.awards') AS awards
   FROM events
   WHERE published IS NOT NULL
     AND json_extract(published, '$.supersededBy') IS NULL
     AND (json_type(published, '$.media') = 'object' OR json_array_length(published, '$.awards') > 0)
  `).all() as CompetitionMediaRow[];
  const owners=new Map<string,CompetitionMediaOwner[]>();
  for(const {id,legacyId,media:raw,awards} of rows){
   const media=raw?JSON.parse(raw):{};
   const photos=awards?(JSON.parse(awards) as {photoSrc?:string}[]).map(award=>award.photoSrc):[];
   const images=[media.logoSrc,media.bannerSrc,media.bannerCardSrc,media.logoVariants?.light,media.logoVariants?.dark,...Object.values(media.teamLogos??{}),...photos];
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
