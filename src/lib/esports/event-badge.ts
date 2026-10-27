export type EventBadge={label:string;color:string};
export function validateCustomEventTags(tags:unknown):string[]{
  if(tags===undefined)return [];
  if(!Array.isArray(tags)||tags.length>5)return ["Add up to 5 custom tags."];
  if(tags.some(tag=>!tag||typeof tag.label!=="string"||!tag.label.trim()||tag.label.length>40||typeof tag.color!=="string"||!/^#[0-9a-fA-F]{6}$/.test(tag.color)))return ["Each custom tag needs a name (up to 40 characters) and a valid color."];
  if(new Set(tags.map(tag=>tag.label.trim().toLowerCase())).size!==tags.length)return ["Custom tag names must be distinct."];
  return [];
}
export const eventBadgeLabels=["Upcoming","Ongoing","Completed","Registration open","Qualifiers","Group stage","Finals","Delayed","Postponed","Cancelled"];
export const eventBadgeColors=["#215da2","#16866b","#8b61b2","#bd6d25","#c62828","#64748b"];
export function eventBadgeStyle(badge?:EventBadge):Record<`--${string}`,string>|undefined{
  return badge&&/^#[0-9a-fA-F]{6}$/.test(badge.color)?{"--tag-ink":`color-mix(in srgb,${badge.color} 65%,var(--es-ink))`,"--tag-bg":`color-mix(in srgb,${badge.color} 12%,var(--es-bg))`}:undefined;
}
