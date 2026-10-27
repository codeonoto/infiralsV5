import 'server-only';
import {publicStudioSnapshot} from './studio-server';
const indexes=new WeakMap<object,Set<string>>();
export async function publishedEsportsMediaNames(){
 const snapshot=await publicStudioSnapshot(),existing=indexes.get(snapshot);if(existing)return existing;
 const sources=[snapshot.catalog,...snapshot.published.map(r=>r.published.event),snapshot.rankings,snapshot.newsroom?.posts.filter(p=>!p.deleted).map(p=>p.published)];
 const names=new Set<string>();for(const match of JSON.stringify(sources).matchAll(/\/dev\/esports-studio-media\/([a-f0-9]{64}\.(?:webp|png|jpg|svg))/g))names.add(match[1]);
 indexes.set(snapshot,names);return names;
}
