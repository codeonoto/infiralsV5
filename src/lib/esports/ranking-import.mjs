// Public, allowlisted source pages only. This is a website import, not an official API.
export const rankingSources={
 'bgmi-teams':{url:'https://esportsamaze.com/bgmi/rankings',game:'bgmi',kind:'teams'},
 'bgmi-players':{url:'https://esportsamaze.com/bgmi/rankings?board=players',game:'bgmi',kind:'players'},
};
export function rankingPhotoMap(html){
 for(const match of html.matchAll(/self\.__next_f\.push\(\[1,("(?:\\.|[^"\\])*")\]\)/g)){
  const text=JSON.parse(match[1]),start=text.indexOf('"logosMap":{');if(start<0)continue;
  const offset=start+'"logosMap":'.length;let depth=0,string=false,escape=false;
  for(let i=offset;i<text.length;i++){const char=text[i];if(string){if(escape)escape=false;else if(char==='\\')escape=true;else if(char==='"')string=false;}else if(char==='"')string=true;else if(char==='{'||char==='[')depth++;else if(char==='}'||char===']'){depth--;if(depth===0)return JSON.parse(text.slice(offset,i+1));}}
 }return {};
}
export function parseBgmiRankingPage(html,kind,fetchedAt){
 let rows;
 for(const match of html.matchAll(/self\.__next_f\.push\(\[1,("(?:\\.|[^"\\])*")\]\)/g)){
  const text=JSON.parse(match[1]),start=text.indexOf('"ranked":[');if(start<0)continue;
  const offset=start+'"ranked":'.length;let depth=0,string=false,escape=false;
  for(let i=offset;i<text.length;i++){const char=text[i];if(string){if(escape)escape=false;else if(char==='\\')escape=true;else if(char==='"')string=false;}else if(char==='"')string=true;else if(char==='['||char==='{')depth++;else if(char===']'||char==='}'){depth--;if(depth===0){rows=JSON.parse(text.slice(offset,i+1));break;}}}
  if(rows)break;
 }
 if(!Array.isArray(rows)||!rows.length||rows.length>1000)throw Error('Ranking source format changed. Saved data is unchanged.');
 const source=rankingSources['bgmi-'+kind];if(!source)throw Error('Unsupported ranking type.');
 const mapped=rows.map((r,index)=>{
  if(typeof (r.entityId??r.key)!=='string'||typeof r.entityName!=='string'||typeof r.totalPoints!=='number'||!Number.isFinite(r.totalPoints)||r.totalPoints<0)throw Error('Ranking source contains incomplete rows.');
  return {id:r.entityId??r.key,rank:index+1,name:r.entityName,team:r.latestTeamName??'',points:r.totalPoints,metrics:[{label:'Events',value:String(r.events??'—')}]};
 });
 const date=html.match(/Latest \((\d{4}-\d{2}-\d{2})\)/)?.[1]??'';
 return {id:'bgmi-'+kind,game:'bgmi',kind,system:'KIE',season:'2026',sourceUrl:source.url,sourceLabel:'eSportsAmaze · KIE-derived standings',asOf:date,fetchedAt,rows:mapped};
}
export async function fetchRankingSource(key){
 const source=rankingSources[key];if(!source)throw Error('Automatic import is not configured for this board. Use a sourced JSON import.');
 const response=await fetch(source.url,{redirect:'error',signal:AbortSignal.timeout(20000),headers:{Accept:'text/html'}});
 if(!response.ok)throw Error('Ranking source is unavailable. Saved data is unchanged.');
 const reader=response.body.getReader(),chunks=[];let bytes=0;
 while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.length;if(bytes>4*1024*1024){await reader.cancel();throw Error('Ranking source is too large.');}chunks.push(value);}
 return parseBgmiRankingPage(Buffer.concat(chunks).toString('utf8'),source.kind,new Date().toISOString());
}
