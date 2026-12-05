import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { ArrowsOutCardinalIcon, CornersOutIcon, FlagCheckeredIcon, MinusIcon, PlusIcon, UsersThreeIcon } from "@phosphor-icons/react";
import type { DestinationPaths, ProgressionBranch, ProgressionEdge } from "@/lib/esports/competition-progression";
import s from "./competition-progression.module.css";

const entryId = Symbol("event teams");
type NodeId = string | typeof entryId;
type Edge = Omit<ProgressionEdge, "from"> & { from: NodeId };
const cardWidth = 310;
const teamRowHeight = 43;
const columnGap = 112;
const rowGap = 22;
const padding = 24;

export function QualificationPaths({ destinations, node, selected, team, stageTeams, teamCount, stageName, teamName }: {
  destinations: DestinationPaths[]; node: (id:string) => ReactNode; selected: (id:string) => boolean;
  team?: (id:string, stageId:string) => ReactNode; stageTeams?: (stageId:string) => string[];
  teamCount?: number; stageName: (id:string) => string; teamName?: (id:string) => string | undefined;
}) {
  const arrow = useId();
  const viewport = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x:number; y:number; left:number; top:number } | null>(null);
  const [routeIndex,setRouteIndex] = useState<number | null>(null);
  const [hoveredTeam,setHoveredTeam] = useState<string | null>(null);
  const [focusedTeam,setFocusedTeam] = useState<string | null>(null);
  const [hoveredStage,setHoveredStage] = useState<string | null>(null);
  const [focusedStage,setFocusedStage] = useState<string | null>(null);
  const [zoom,setZoom] = useState(1);
  const zoomTarget = useRef<{left:number;top:number} | null>(null);
  const edges: Edge[] = [];
  const nodes = new Set<NodeId>();
  const finals = new Set(destinations.map(destination => destination.id));
  function collect(branches: ProgressionBranch[]) {
    for (const {edge,incoming} of branches) {
      nodes.add(edge.from);
      nodes.add(edge.to);
      edges.push(edge);
      collect(incoming);
    }
  }
  for (const destination of destinations) collect(destination.incoming);
  const rosters = new Map([...nodes].flatMap(id => typeof id === "string" ? [[id,[...new Set([
    ...(stageTeams?.(id) ?? []),
    ...edges.filter(edge => edge.to === id || edge.from === id).flatMap(edge => edge.teamIds ?? []),
  ])]] as const] : []));
  if (teamCount) {
    const incoming = new Set(edges.map(edge => edge.to));
    for (const id of nodes) if (typeof id === "string" && !incoming.has(id)) edges.unshift({from:entryId,to:id,label:""});
    nodes.add(entryId);
  }

  // Each stage gets one card, at the furthest column reached by its prerequisites.
  const depths = new Map<NodeId, number>([...nodes].map(id => [id,0]));
  for (let pass = 1; pass < nodes.size; pass++) {
    let changed = false;
    for (const {from,to} of edges) {
      const next = depths.get(from)! + 1;
      if (next >= nodes.size || next <= depths.get(to)!) continue;
      depths.set(to,next);
      changed = true;
    }
    if (!changed) break;
  }
  const columns = Map.groupBy(nodes,id => depths.get(id)!);
  const lastColumn = Math.max(0,...columns.keys());
  const crossEdges = edges.filter(({from,to}) => depths.get(to)! - depths.get(from)! > 1);
  const upperRail = Math.min(84,12 + crossEdges.length*12);
  const positions = new Map<NodeId,{x:number;y:number;height:number}>();
  let bottom = 0;
  for (const [depth,ids] of columns) {
    let y = padding + upperRail;
    for (const id of ids) {
      const height = id === entryId ? 150 : 116 + Math.ceil((rosters.get(id)?.length ?? 0)/2)*teamRowHeight;
      positions.set(id,{x:padding+depth*(cardWidth+columnGap),y,height});
      bottom = Math.max(bottom,y+height);
      y += height+rowGap;
    }
  }
  const height = bottom + padding;
  const width = padding*2 + (cardWidth+columnGap)*lastColumn + cardWidth;
  const activeTeam = hoveredTeam ?? (hoveredStage ? null : focusedTeam);
  const activeStage = activeTeam ? null : hoveredStage ?? focusedStage;
  const highlightedTeams = new Set(activeTeam ? [activeTeam] : activeStage ? rosters.get(activeStage) : []);
  const inspectedRoute = routeIndex == null ? undefined : edges[routeIndex];
  const nodeName = (id:NodeId) => id === entryId ? "Event teams" : stageName(id);
  function routeLabel(edge: Edge) { return `${nodeName(edge.from)} to ${nodeName(edge.to)}`; }
  const highlighting = Boolean(activeTeam || activeStage);
  // A team appearing in both stage rosters does not establish how it advanced.
  const teamFollows = (edge:Edge) => (edge.from === entryId ? rosters.get(edge.to) : edge.teamIds)?.some(id => highlightedTeams.has(id)) ?? false;
  const teamRoutes = highlighting ? edges.filter(edge => edge.from !== entryId && teamFollows(edge)).map(routeLabel).join(" · ") : "";
  const finalPosition = positions.get(destinations[0]?.id);
  const finalLeft = finalPosition?.x ?? 0;
  const finalTop = finalPosition ? Math.max(0,finalPosition.y-upperRail-padding) : 0;
  useLayoutEffect(() => {
    viewport.current?.scrollTo({left:finalLeft-16,top:finalTop,behavior:"instant"});
  },[finalLeft,finalTop]);
  useLayoutEffect(() => {
    if (zoomTarget.current) viewport.current?.scrollTo({...zoomTarget.current,behavior:"instant"});
    zoomTarget.current = null;
  },[zoom]);

  function changeZoom(next:number, target?:{left:number;top:number}) {
    const el = viewport.current;
    if (!el) return;
    const scale = Math.max(.05,Math.min(1.6,Math.round(next*100)/100));
    const {clientWidth,clientHeight,scrollLeft,scrollTop}=el;
    const left = (scrollLeft+clientWidth/2)*scale/zoom-clientWidth/2;
    const top = (scrollTop+clientHeight/2)*scale/zoom-clientHeight/2;
    if (scale === zoom) {
      if (target) el.scrollTo({...target,behavior:"instant"});
      return;
    }
    zoomTarget.current = target ?? {left,top};
    setZoom(scale);
  }
  const zoomAtPointer = useEffectEvent((event: WheelEvent) => {
    if (!event.deltaY || !viewport.current) return;
    event.preventDefault();
    const el = viewport.current;
    const rect = el.getBoundingClientRect();
    const x = event.clientX-rect.left, y = event.clientY-rect.top;
    const scale = Math.max(.05,Math.min(1.6,Math.round(zoom*(event.deltaY<0 ? 1.12 : 1/1.12)*100)/100));
    changeZoom(scale,{left:(el.scrollLeft+x)*scale/zoom-x,top:(el.scrollTop+y)*scale/zoom-y});
  });
  useEffect(() => {
    const el = viewport.current;
    const wheel = (event:WheelEvent) => zoomAtPointer(event);
    el?.addEventListener("wheel",wheel,{passive:false});
    return () => el?.removeEventListener("wheel",wheel);
  },[]);

  function panKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    if (event.key === "+" || event.key === "-" || event.key === "=") {
      event.preventDefault();
      changeZoom(zoom+(event.key === "-" ? -.15 : .15));
      return;
    }
    const directions: Record<string,[number,number]> = {ArrowUp:[0,-90],ArrowDown:[0,90],ArrowLeft:[-90,0],ArrowRight:[90,0]};
    const step = directions[event.key];
    if (!step) return;
    event.preventDefault();
    event.currentTarget.scrollBy(step[0],step[1]);
  }
  function startPan(event:PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || (event.target as Element).closest("button,a,[role=button]")) return;
    const el = event.currentTarget;
    drag.current = { x:event.clientX,y:event.clientY,left:el.scrollLeft,top:el.scrollTop };
    el.setPointerCapture(event.pointerId);
  }
  function movePan(event:PointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    const {x,y,left,top} = drag.current;
    event.currentTarget.scrollTo(left+x-event.clientX,top+y-event.clientY);
  }
  function endPan(event:PointerEvent<HTMLDivElement>) {
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  return <section className={s.qualification} aria-label="Qualification paths">
    <div className={s.canvasTools}>
      <span><ArrowsOutCardinalIcon size={17} aria-hidden="true"/> Drag to pan · Scroll to zoom</span>
      <div>
        <div className={s.zoomControls} role="group" aria-label="Diagram zoom">
          <button type="button" aria-label="Zoom out" disabled={zoom<=.15} onClick={()=>changeZoom(zoom-.15)}><MinusIcon size={15}/></button>
          <button type="button" aria-label={`Zoom ${Math.round(zoom*100)} percent. Reset zoom`} onClick={()=>changeZoom(1)}>{Math.round(zoom*100)}%</button>
          <button type="button" aria-label="Zoom in" disabled={zoom>=1.6} onClick={()=>changeZoom(zoom+.15)}><PlusIcon size={15}/></button>
          <button type="button" onClick={() => {
            const el=viewport.current;
            if(el) changeZoom(Math.floor(100*Math.min(el.clientWidth/width,el.clientHeight/height,1))/100,{left:0,top:0});
          }}><CornersOutIcon size={15} aria-hidden="true"/>Fit map</button>
        </div>
        <button type="button" onClick={() => changeZoom(1,{left:0,top:0})}>Event start</button>
        <button type="button" onClick={() => changeZoom(1,{left:finalLeft-16,top:finalTop})}>Go to finals</button>
      </div>
    </div>
    <div className={s.routeReadout}>
      {activeTeam ? <><strong>{teamName?.(activeTeam) ?? "Selected team"}</strong>
        <span title={teamRoutes || undefined}>{teamRoutes || "No confirmed route published"}</span></>
        : activeStage ? <><strong>{stageName(activeStage)}</strong>
          <span title={teamRoutes || undefined}>{highlightedTeams.size} {highlightedTeams.size === 1 ? "team" : "teams"} · {teamRoutes || "No confirmed routes published"}</span></>
        : inspectedRoute ? <><strong>{routeLabel(inspectedRoute)}</strong>{inspectedRoute.label && <span>{inspectedRoute.label}</span>}</>
          : <span>Select an arrow or hover over a stage or team to see the routes.</span>}
      {inspectedRoute && <button type="button" onClick={()=>setRouteIndex(null)}>Clear route</button>}
    </div>
    <div className={s.viewport} ref={viewport} tabIndex={0} role="region" aria-label="Scrollable qualification diagram"
      onPointerDown={startPan} onPointerMove={movePan} onPointerUp={endPan}
      onPointerCancel={endPan} onLostPointerCapture={endPan} onKeyDown={panKeys}>
      <div className={s.scaledCanvas} style={{width:width*zoom,height:height*zoom}}>
      <div className={s.canvas} style={{width,height,transform:`scale(${zoom})`}}>
        <svg className={s.wires} width={width} height={height} aria-label="Qualification routes">
          <defs><marker id={arrow} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M1 1L8 5L1 9" fill="none" stroke="currentColor" strokeWidth="1.5"/>
          </marker></defs>
          {edges.map((edge,index) => {
            const from = positions.get(edge.from)!;
            const to = positions.get(edge.to)!;
            const x1 = from.x + cardWidth, x2 = to.x - 5;
            const offset = ((index % 5)-2)*10;
            const y1 = from.y+Math.min(from.height/2,89)+offset, y2 = to.y+Math.min(to.height/2,89)+offset;
            const distance = (x2-x1)/2;
            const cross = crossEdges.indexOf(edge);
            const rail = padding + 6 + (cross%6)*12;
            const departure = x1 + 18 + (cross%6)*8;
            const arrival = x2 - 18 - (cross%6)*8;
            const path = cross < 0
              ? Math.abs(y1-y2) < 12
                ? `M${x1} ${y1} C${x1+distance} ${y1},${x2-distance} ${y2-35},${x2} ${y2}`
                : `M${x1} ${y1} C${x1+distance} ${y1},${x2-distance} ${y2},${x2} ${y2}`
              : `M${x1} ${y1} Q${departure} ${y1} ${departure} ${y1-16} V${rail+12} Q${departure} ${rail} ${departure+12} ${rail} H${arrival-12} Q${arrival} ${rail} ${arrival} ${rail+12} V${y2-16} Q${arrival} ${y2} ${x2} ${y2}`;
            const highlighted = highlighting ? teamFollows(edge) : edge === inspectedRoute;
            const toggle = () => setRouteIndex(previous=>previous===index ? null : index);
            return <g key={index} data-highlight={highlighted || undefined} data-muted={Boolean(highlighting || inspectedRoute) && !highlighted || undefined}>
              <path className={s.routeStroke} d={path} markerEnd={`url(#${arrow})`} aria-hidden="true"
                data-qualification-edge={`${edge.from === entryId ? "entry" : edge.from}:${edge.to}`} data-highlight={highlighted || undefined}/>
              <path className={s.routeTarget} d={path} role="button" tabIndex={0} aria-label={routeLabel(edge)}
                aria-pressed={edge===inspectedRoute} onClick={toggle} onKeyDown={event=>{
                  if(event.key==="Enter" || event.key===" "){event.preventDefault();toggle();}
                  if(event.key==="Escape")setRouteIndex(null);
                }}/>
            </g>;
          })}
        </svg>
        {[...positions].map(([id,{x,y,height}]) => {
          const entry = id === entryId;
          const roster = entry ? [] : rosters.get(id) ?? [];
          const routes = edges.filter(edge => edge.from === id);
          const final = !entry && finals.has(id);
          return <article key={entry ? "entry" : id} className={s.diagramCard} style={{left:x,top:y,width:cardWidth,height}}
            data-qualification-node={entry ? "entry" : id} data-final={final || undefined}
            data-selected={!entry && (selected(id) || activeStage===id || roster.some(teamId=>highlightedTeams.has(teamId))
              || !highlighting && inspectedRoute && (inspectedRoute.to===id || inspectedRoute.from===id)) || undefined}
            onPointerEnter={event=>{if(!entry && event.pointerType==="mouse")setHoveredStage(id);}}
            onPointerLeave={()=>setHoveredStage(null)}>
            <header onFocus={()=>{if(!entry)setFocusedStage(id);}} onBlur={()=>setFocusedStage(null)}>
              {final ? <FlagCheckeredIcon size={19} aria-hidden="true"/> : <UsersThreeIcon size={19} aria-hidden="true"/>}
              <h3>{entry ? "Event teams" : node(id)}</h3>
            </header>
            {entry ? <p className={s.entryCount}><strong>{teamCount}</strong><span>Registered teams</span></p> : <>
              <div className={s.nodeBody}>
                {team && roster.length > 0 && <div className={s.nodeTeams}>
                  {roster.map(teamId => <div key={teamId} data-team={teamId} data-team-highlight={highlightedTeams.has(teamId) || undefined}
                    onPointerEnter={event=>{if(event.pointerType==="mouse")setHoveredTeam(teamId);}} onPointerLeave={()=>setHoveredTeam(null)}
                    onFocus={()=>setFocusedTeam(teamId)} onBlur={()=>setFocusedTeam(null)}>{team(teamId,id)}</div>)}
                </div>}
                {!roster.length && routes.some(route => route.places !== undefined) && <span className={s.nodeNote}>Qualifiers pending</span>}
              </div>
              <footer className={s.nodeFooter}>{routes.length ? `${routes.length} ${routes.length === 1 ? "route" : "routes"}` : `${roster.length} ${roster.length === 1 ? "team" : "teams"}`}</footer>
            </>}
          </article>;
        })}
      </div>
      </div>
    </div>
  </section>;
}
