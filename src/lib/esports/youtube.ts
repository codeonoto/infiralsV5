/** Extract only a video ID; never embed an arbitrary supplied URL. */
export function youtubeVideoId(value:string):string|null {
 if(/^[\w-]{11}$/.test(value.trim()))return value.trim();
 try{
  const url=new URL(value.trim());if(url.protocol!=="https:")return null;
  const host=url.hostname.replace(/^www\./,""),id=host==="youtu.be"?url.pathname.slice(1):["youtube.com","m.youtube.com","youtube-nocookie.com"].includes(host)?url.searchParams.get("v")??url.pathname.match(/^\/(?:embed|live|shorts)\/([\w-]{11})/)?.[1]:null;
  return id&&/^[\w-]{11}$/.test(id)?id:null;
 }catch{return null;}
}
