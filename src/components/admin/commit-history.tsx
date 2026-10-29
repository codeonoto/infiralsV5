"use client";

import {useLayoutEffect,useMemo,useRef,useState} from "react";
import type {OperationsSnapshot} from "@/lib/admin/operations";
import {commitLanes} from "@/lib/admin/commit-graph";
import s from "./admin-operations.module.css";

export function CommitHistory({deployment:d}:{deployment:OperationsSnapshot["deployment"]}){
  const list=useRef<HTMLOListElement>(null),[positions,setPositions]=useState<number[]>([]),[height,setHeight]=useState(0);
  const structure=d.commits.map(c=>c.sha+":"+c.parents.join(",")).join(";");
  const graph=useMemo(()=>commitLanes(d.commits),[d.commits]);
  useLayoutEffect(()=>{
    const element=list.current;if(!element)return;
    function measure(){
      if(!element)return;
      const top=element.getBoundingClientRect().top;
      const next=Array.from(element.children).map(li=>li.getBoundingClientRect().top-top+10);
      setPositions(old=>old.length===next.length&&old.every((n,i)=>Math.abs(n-next[i])<.5)?old:next);
      setHeight(element.scrollHeight);
    }
    const observer=new ResizeObserver(measure);observer.observe(element);Array.from(element.children).forEach(li=>observer.observe(li));
    measure();return()=>observer.disconnect();
  },[structure]);
  const date=(value:string)=>new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"}).format(new Date(value))+" IST";
  return <div className={s.graphScroll}><div className={s.graphCanvas} style={{paddingLeft:graph.width}}>
    <svg className={s.gitGraph} width={graph.width} height={height} aria-hidden="true">
      {graph.edges.map(({from,to})=>positions[from.index]!==undefined&&positions[to.index]!==undefined?<path key={from.sha+to.sha} d={`M${from.lane*18+8},${positions[from.index]} C${from.lane*18+8},${positions[from.index]+25} ${to.lane*18+8},${positions[to.index]-25} ${to.lane*18+8},${positions[to.index]}`} data-lane={from.lane%3}/>:null)}
      {graph.nodes.map(node=>positions[node.index]!==undefined?<circle key={node.sha} cx={node.lane*18+8} cy={positions[node.index]} r={node.sha===d.sha?5:3.5} data-lane={node.lane%3}/>:null)}
    </svg>
    <ol ref={list} className={s.graphRows}>{d.commits.map(commit=><li key={commit.sha}><strong>{commit.subject}</strong><small><code title={commit.sha}>{commit.sha.slice(0,7)}</code> · {date(commit.at)}</small>{commit.parents.length>1&&<small>Merge · {commit.parents.map(p=>p.slice(0,7)).join(" + ")}</small>}{d.branches.filter(b=>b.sha===commit.sha).map(b=><span key={b.name} className={s.branchTag}>{b.name}</span>)}</li>)}</ol>
  </div></div>;
}
