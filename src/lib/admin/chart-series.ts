export type ChartSample={at:string;value:number|null};

// Missing observations break the plotted line; they must not become zero readings.
export function chartSegments(rows:ChartSample[],maximum=100){
  const maximumValue=Number.isFinite(maximum)&&maximum>0?maximum:100;
  const segments:{at:string;value:number;x:number;y:number}[][]=[];
  let current:{at:string;value:number;x:number;y:number}[]=[];
  for(const [index,row] of rows.entries()){
    if(row.value===null||!Number.isFinite(row.value)||!Number.isFinite(Date.parse(row.at))){
      if(current.length)segments.push(current);current=[];continue;
    }
    current.push({at:row.at,value:row.value,x:12+index/Math.max(1,rows.length-1)*586,y:142-Math.min(maximumValue,Math.max(0,row.value))/maximumValue*125});
  }
  if(current.length)segments.push(current);
  return {segments,maximum:maximumValue,count:segments.reduce((sum,part)=>sum+part.length,0)};
}
