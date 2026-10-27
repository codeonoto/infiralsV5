import type { StudioDocument } from "./studio-model";
// Choices only: operators still select the actual map for every new match.
export function studioMaps(d:StudioDocument){
  const saved=d.event.archive?.maps??[];
  return [...new Set([...saved,...(d.event.game==="bgmi"||d.event.game==="pubgm"?["Erangel","Miramar","Rondo"]:[]),...d.matches.map(m=>m.map)])].filter(map=>map.trim()&&!/^Match\s+\d+$/i.test(map));
}
