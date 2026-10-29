export function commitLanes(commits:{sha:string;parents:string[]}[]){
  const waiting:string[]=[],nodes:{sha:string;lane:number;index:number}[]=[];
  for(const [index,commit] of commits.entries()){
    let lane=waiting.indexOf(commit.sha);
    if(lane<0){lane=waiting.indexOf("");if(lane<0)lane=waiting.length;}
    nodes.push({sha:commit.sha,lane,index});
    const first=commit.parents[0];
    waiting[lane]=first&&!waiting.includes(first)?first:"";
    for(const parent of commit.parents.slice(1)){
      if(waiting.includes(parent))continue;
      const empty=waiting.indexOf("");waiting[empty<0?waiting.length:empty]=parent;
    }
  }
  const bySha=new Map(nodes.map(node=>[node.sha,node]));
  const edges=commits.flatMap(commit=>commit.parents.flatMap(parent=>{
    const from=bySha.get(commit.sha),to=bySha.get(parent);
    return from&&to?[{from,to}]:[];
  }));
  return {nodes,edges,width:Math.max(1,...nodes.map(n=>n.lane+1))*18+14};
}
