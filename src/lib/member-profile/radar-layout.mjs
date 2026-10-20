export function radarPlaytimeFraction(hours) { return Math.min(1,Math.max(0,Number(hours)||0)/1000); }

/** Keep every category visible, with non-overlapping labels on either side. */
export function radarLayout(count) {
  const height=Math.max(240,(Math.floor(count/2)+1)*17+40);
  const center={x:160,y:height/2};
  const radius=72;
  const point=(index,distance)=>{
    const angle=-Math.PI/2+index*Math.PI*2/Math.max(1,count);
    return {x:center.x+Math.cos(angle)*distance,y:center.y+Math.sin(angle)*distance};
  };
  const labels=Array.from({length:count},(_,index)=>{
    const edge=point(index,radius);
    return {index,edge,right:edge.x>=center.x-.01,x:0,y:0};
  });
  for(const right of [false,true]) {
    const side=labels.filter(label=>label.right===right).sort((a,b)=>a.edge.y-b.edge.y);
    const span=Math.min(height-40,Math.max(176,(side.length-1)*17));
    side.forEach((label,index)=>{
      label.x=right?248:72;
      label.y=side.length===1?center.y:center.y-span/2+index*span/(side.length-1);
    });
  }
  return {width:320,height,center,radius,labels,point};
}
