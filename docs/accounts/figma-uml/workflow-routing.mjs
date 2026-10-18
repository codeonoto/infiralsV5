// Orthogonal, rounded branches avoid the card rectangles.
export function routeBranches(nodes, specs, text, width, height) {
  const boxes=[...nodes.values()].map(n=>({x:n.x-20,y:n.y-20,w:n.w+40,h:n.h+40}));
  const usage=new Map();
  const intersects=(a,b)=>boxes.some(r=>a[0]===b[0] ? a[0]>r.x&&a[0]<r.x+r.w&&Math.max(a[1],b[1])>r.y&&Math.min(a[1],b[1])<r.y+r.h : a[1]>r.y&&a[1]<r.y+r.h&&Math.max(a[0],b[0])>r.x&&Math.min(a[0],b[0])<r.x+r.w);
  const port=(n,side)=>side==='right'?[n.x+n.w,n.y+n.h/2]:side==='left'?[n.x,n.y+n.h/2]:side==='bottom'?[n.x+n.w/2,n.y+n.h]:[n.x+n.w/2,n.y];
  const stub=(p,side)=>[p[0]+(side==='right'?50:side==='left'?-50:0),p[1]+(side==='bottom'?50:side==='top'?-50:0)];
  return specs.map(spec=>{
    const a=nodes.get(spec.from),b=nodes.get(spec.to);
    const sideA=spec.sourceSide||(spec.side==='right'?'right':spec.side==='left'?'left':'bottom');
    const sideB=spec.targetSide||(spec.side==='right'?'left':spec.side==='left'?'right':'top');
    const start=port(a,sideA),end=port(b,sideB),s=stub(start,sideA),e=stub(end,sideB);
    const xs=[...new Set([40,width-40,s[0],e[0],...boxes.flatMap(r=>[r.x-45,r.x+r.w+45])])].sort((a,b)=>a-b);
    const ys=[...new Set([180,height-220,s[1],e[1],...boxes.flatMap(r=>[r.y-45,r.y+r.h+45])])].sort((a,b)=>a-b);
    const nx=xs.length,index=(x,y)=>y*nx+x,point=i=>[xs[i%nx],ys[Math.floor(i/nx)]],begin=index(xs.indexOf(s[0]),ys.indexOf(s[1])),goal=index(xs.indexOf(e[0]),ys.indexOf(e[1]));
    const score=new Map([[begin,0]]),previous=new Map(),closed=new Set(),open=[{id:begin,f:0}];
    const push=item=>{open.push(item);let i=open.length-1;while(i>0){const p=(i-1)>>1;if(open[p].f<=item.f)break;open[i]=open[p];i=p;}open[i]=item;};
    const pop=()=>{const item=open[0],last=open.pop();if(open.length){let i=0;while(i*2+1<open.length){let c=i*2+1;if(c+1<open.length&&open[c+1].f<open[c].f)c++;if(open[c].f>=last.f)break;open[i]=open[c];i=c;}open[i]=last;}return item;};
    while(open.length){const {id}=pop();if(closed.has(id))continue;if(id===goal)break;closed.add(id);const x=id%nx,y=Math.floor(id/nx),p=point(id);for(const [xx,yy] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){if(xx<0||xx>=nx||yy<0||yy>=ys.length)continue;const next=index(xx,yy),q=point(next);if(intersects(p,q))continue;const key=[id,next].sort((a,b)=>a-b).join('-'),g=score.get(id)+Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1])+(usage.get(key)||0)*90;if(g<(score.get(next)??Infinity)){score.set(next,g);previous.set(next,id);push({id:next,f:g+Math.abs(q[0]-e[0])+Math.abs(q[1]-e[1])});}}}
    if(!score.has(goal))throw Error(`No clear route: ${spec.from} → ${spec.to}`);
    const ids=[goal];while(ids[0]!==begin)ids.unshift(previous.get(ids[0]));for(let i=1;i<ids.length;i++){const key=[ids[i-1],ids[i]].sort((a,b)=>a-b).join('-');usage.set(key,(usage.get(key)||0)+1);}
    const raw=[start,...ids.map(point),end],points=[];for(const p of raw){while(points.length>=2){const aa=points.at(-2),bb=points.at(-1);if((aa[0]===bb[0]&&bb[0]===p[0])||(aa[1]===bb[1]&&bb[1]===p[1]))points.pop();else break;}points.push(p);}
    let d=`M ${points[0].join(' ')}`;for(let i=1;i<points.length-1;i++){const aa=points[i-1],bb=points[i],cc=points[i+1],l1=Math.hypot(bb[0]-aa[0],bb[1]-aa[1]),l2=Math.hypot(cc[0]-bb[0],cc[1]-bb[1]),r=Math.min(28,l1/2,l2/2);d+=` L ${bb[0]+(aa[0]-bb[0])*r/l1} ${bb[1]+(aa[1]-bb[1])*r/l1} Q ${bb.join(' ')} ${bb[0]+(cc[0]-bb[0])*r/l2} ${bb[1]+(cc[1]-bb[1])*r/l2}`;}d+=` L ${end.join(' ')}`;
    const last=points.at(-2),angle=Math.atan2(end[1]-last[1],end[0]-last[0]),sz=18;
    const arrow=`M ${end[0]-sz*Math.cos(angle-.52)} ${end[1]-sz*Math.sin(angle-.52)} L ${end.join(' ')} L ${end[0]-sz*Math.cos(angle+.52)} ${end[1]-sz*Math.sin(angle+.52)}`;
    let longest=0,labelPoint=s;for(let i=1;i<points.length;i++){const aa=points[i-1],bb=points[i],len=Math.hypot(bb[0]-aa[0],bb[1]-aa[1]);if(len>longest){longest=len;labelPoint=[(aa[0]+bb[0])/2,(aa[1]+bb[1])/2];}}
    return `<g id="${spec.from}-to-${spec.to}"><path d="${d}" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/><path d="${arrow}" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/>${spec.label?text(spec.label,labelPoint[0]+12,labelPoint[1]-14,19,500,'#ffffff'):''}</g>`;
  });
}
