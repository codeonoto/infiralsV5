export function studioOriginAllowed(request:Request,expected:string|undefined,development=false){
  const origin=request.headers.get("origin");
  if(!origin||!expected||request.headers.get("sec-fetch-site")==="cross-site")return false;
  try{
    const requested=new URL(request.url),source=new URL(origin),configured=new URL(expected);
    // Next can reconstruct request.url with its internal hostname behind a proxy.
    // Match the browser Origin to the explicitly configured origin and actual Host.
    const host=request.headers.get("host")??requested.host;
    if(origin!==source.origin||source.host!==host)return false;
    if(origin===expected)return true;
    const local=(url:URL)=>url.protocol==="http:"&&["localhost","127.0.0.1","[::1]"].includes(url.hostname);
    return development&&local(source)&&local(configured)&&source.port===configured.port;
  }catch{return false;}
}
