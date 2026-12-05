export type StudioImageKind="banner"|"logo"|"podium"|"award";
export type StudioImageSettings={x:number;y:number;zoom:number;fit:"contain"|"cover";background:"none"|"light"|"dark"};
export type StudioArtwork={source:string;views:Record<string,StudioImageSettings>};
export type StudioImageView={id:string;label:string;width:number;height:number};
export function setStudioArtwork(d:{artwork?:Record<string,StudioArtwork>},key:string,value?:StudioArtwork){if(value){d.artwork??={};d.artwork[key]=value;}else if(d.artwork)delete d.artwork[key];}
export function replaceStudioArtwork(artwork: Record<string, StudioArtwork> | undefined, key: string, value?: StudioArtwork) {
  const draft = { artwork: { ...artwork } };
  setStudioArtwork(draft, key, value);
  return Object.keys(draft.artwork).length ? draft.artwork : undefined;
}
export const studioImageViews:Record<StudioImageKind,StudioImageView[]>={
  banner:[{id:"detail",label:"Event page",width:2000,height:525},{id:"card",label:"Event card",width:960,height:540}],
  logo:[{id:"logo",label:"Logo",width:512,height:512}],
  podium:[{id:"podium",label:"Podium card",width:1200,height:675}],
  award:[{id:"award",label:"Award card",width:600,height:600}],
};
export const studioImageBackgrounds={none:"transparent",light:"linear-gradient(135deg,#ffffff,#eeeae2)",dark:"linear-gradient(135deg,#30343a,#151719)"};
export function studioImageDefaults(kind:StudioImageKind):StudioImageSettings{return {x:0,y:0,zoom:1,fit:kind==="logo"||kind==="award"?"contain":"cover",background:"none"};}
export function validStudioImageSettings(v:unknown):v is StudioImageSettings{
  if(!v||typeof v!=="object")return false;const s=v as StudioImageSettings;
  return [s.x,s.y,s.zoom].every(n=>typeof n==="number"&&Number.isFinite(n))&&Math.abs(s.x)<=100&&Math.abs(s.y)<=100&&s.zoom>=.25&&s.zoom<=4&&["contain","cover"].includes(s.fit)&&["none","light","dark"].includes(s.background);
}
/** Preview percentages and server pixels use this same geometry. Offsets use frame dimensions. */
export function studioImagePlacement(source:{width:number;height:number},view:{width:number;height:number},s:StudioImageSettings){
  const scale=(s.fit==="cover"?Math.max:Math.min)(view.width/source.width,view.height/source.height)*s.zoom;
  const width=Math.max(1,Math.round(source.width*scale)),height=Math.max(1,Math.round(source.height*scale));
  return {width,height,left:Math.round((view.width-width)/2+s.x/100*view.width),top:Math.round((view.height-height)/2+s.y/100*view.height)};
}
