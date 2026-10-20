type Slot={id:string;x:number;y:number};
export function closestGameSlot(point:{x:number;y:number},slots:Slot[]){return [...slots].sort((a,b)=>Math.hypot(point.x-a.x,point.y-a.y)-Math.hypot(point.x-b.x,point.y-b.y))[0]?.id;}
export function directionalGameSlot(origin:{x:number;y:number},slots:Slot[],key:string){return closestGameSlot(origin,slots.filter(slot=>key==="ArrowLeft"?slot.x<origin.x-1:key==="ArrowRight"?slot.x>origin.x+1:key==="ArrowUp"?slot.y<origin.y-1:key==="ArrowDown"?slot.y>origin.y+1:false));}
