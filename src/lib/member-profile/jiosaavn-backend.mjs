// Adapted from sumitkolhe/jiosaavn-api (MIT). See THIRD-PARTY-JIOSAAVN-LICENSE.txt.
// This adapter runs inside our Node backend; it never calls a shared API host.
import {createDecipheriv} from 'node:crypto';

function images(value) {
  if(typeof value!=='string')return [];
  return ['50x50','150x150','500x500'].map(quality=>({quality,url:value.replace(/150x150|50x50/,quality).replace(/^http:/,'https:')}));
}
function streams(value) {
  if(typeof value!=='string'||!value||value.length>4096)return [];
  try {
    // Three identical DES keys provide the upstream wrapper's DES-ECB operation
    // using Node's supported Triple DES cipher, without a legacy crypto flag.
    const key=Buffer.from('38346591');
    const decoder=createDecipheriv('des-ede3',Buffer.concat([key,key,key]),null);
    const url=Buffer.concat([decoder.update(Buffer.from(value,'base64')),decoder.final()]).toString('utf8').replace(/^http:/,'https:');
    return ['12','48','96','160','320'].map(rate=>({quality:`${rate}kbps`,url:url.replace('_96',`_${rate}`)}));
  }catch{return [];}
}
function song(item) {
  const info=item.more_info??{};
  return {id:item.id,name:item.title,duration:Number(info.duration)||0,url:item.perma_url,
    artists:{primary:info.artistMap?.primary_artists??(info.primary_artists?[{name:info.primary_artists}]:[])},
    image:images(item.image),downloadUrl:streams(info.encrypted_media_url)};
}
function playlist(item) {
  return {id:item.id,name:item.title,url:item.perma_url,image:images(item.image),songCount:Number(item.list_count??item.more_info?.song_count)||0,songs:Array.isArray(item.list)?item.list.map(song):[]};
}
export async function localJioSaavnFetch(input,options={}) {
  const request=new URL(input);
  const upstream=new URL('https://www.jiosaavn.com/api.php');
  for(const [key,value] of Object.entries({_format:'json',_marker:'0',api_version:'4',ctx:'web6dot0'}))upstream.searchParams.set(key,value);
  const params=request.searchParams;
  let map;
  switch(request.pathname) {
    case '/search/songs':
      upstream.searchParams.set('__call','search.getResults');
      upstream.searchParams.set('q',params.get('query')??'');
      upstream.searchParams.set('n','12');upstream.searchParams.set('p','0');
      map=data=>({results:Array.isArray(data.results)?data.results.map(song):[]});break;
    case '/songs':
      upstream.searchParams.set('__call','song.getDetails');
      upstream.searchParams.set('pids',params.get('ids')??'');
      map=data=>Array.isArray(data.songs)?data.songs.map(song):[];break;
    case '/playlists':
      upstream.searchParams.set('__call','playlist.getDetails');
      upstream.searchParams.set('listid',params.get('id')??'');upstream.searchParams.set('n','100');upstream.searchParams.set('p','0');
      map=playlist;break;
    case '/search/playlists':
      upstream.searchParams.set('__call','search.getPlaylistResults');upstream.searchParams.set('q',params.get('query')??'');upstream.searchParams.set('n','12');upstream.searchParams.set('p','0');
      map=data=>({results:Array.isArray(data.results)?data.results.map(playlist):[]});break;
    default: return Response.json({success:false},{status:400});
  }
  const response=await fetch(upstream,{...options,redirect:'error',headers:{Accept:'application/json'}});
  if(!response.ok)return new Response(null,{status:response.status,headers:response.headers});
  const data=await response.json();
  if(!data||typeof data!=='object'||data.error)return Response.json({success:false},{status:502});
  return Response.json({success:true,data:map(data)});
}
