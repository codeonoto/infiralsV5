export type AdminTrend={points:{at:string;value:number}[];change:number;percent:number|null};

/** Counts are reconstructed from retained records, never from invented samples. */
export function creationTrend(dates:string[],now:number):AdminTrend{
  const times=dates.map(Date.parse).filter(Number.isFinite).sort((a,b)=>a-b);
  const points=Array.from({length:8},(_,index)=>{
    const at=now-(7-index)*86400000;
    return {at:new Date(at).toISOString(),value:times.filter(time=>time<=at).length};
  });
  const before=points[0].value,current=points.at(-1)!.value,change=current-before;
  return {points,change,percent:before?change/before*100:null};
}
