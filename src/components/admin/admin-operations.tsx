"use client";

import {useState} from "react";
import {ArrowUpRightIcon,GitBranchIcon,WarningCircleIcon,TerminalIcon,CpuIcon,HardDrivesIcon,ClockIcon,CloudIcon,GitCommitIcon,DatabaseIcon} from "@phosphor-icons/react";
import type {AdminNavigate,AdminTab} from "@/lib/admin/overview";
import type {TrafficPeriod} from "@/lib/admin/traffic-period";
import type {OperationService,OperationsSnapshot} from "@/lib/admin/operations";
import {BoardTable,TableHeader,TableColumn,TableBody,TableRow,TableCell} from "./board-table";
import s from "./admin-operations.module.css";
import {AdminAnalytics} from "./admin-analytics";
import {AdminAlerts} from "./admin-alerts";
import {AdminLogs} from "./admin-logs";
import {CommitHistory} from "./commit-history";
import {AdminBadge,AdminBars,AdminEmpty,AdminField,AdminLineChart,AdminMetric as Metric,AdminPanel as Panel} from "./admin-ui";
import {formatBytes as bytes,formatDate as date,formatDuration as duration,formatPercent as percent} from "./admin-format";

function LineChart({rows,metric}:{rows:OperationsSnapshot["history"];metric:"cpu"|"memory"}){return <AdminLineChart rows={rows.map(r=>({at:r.at,value:r[metric]}))} label={metric==="cpu"?"CPU usage":"Memory usage"}/>;}

function ServerMonitoring({snapshot:o,serviceId,navigate,delayed}:{snapshot:OperationsSnapshot;serviceId:string|null;navigate:AdminNavigate;delayed:boolean}){
  const [query,setQuery]=useState("");
  const [onlyUnhealthy,setOnlyUnhealthy]=useState(false);
  const h=o.host;
  const isRunning=(service:OperationService)=>service.state==="active"&&service.detail!=="unhealthy";
  const unhealthy=o.services.filter(service=>!isRunning(service));
  const selected=o.services.find(row=>row.id===serviceId)??o.services[0];
  const visible=o.services.filter(service=>(!onlyUnhealthy||!isRunning(service))&&
    (service.name+" "+service.id).toLowerCase().includes(query.trim().toLowerCase()));

  return <div className={s.root}>
    <div className={s.metrics}>
      <Metric icon={DatabaseIcon} tone="danger" label="Host memory" value={percent(h.memoryUsed/h.memoryTotal*100)} detail={`${bytes(h.memoryUsed)} / ${bytes(h.memoryTotal)}`}/>
      <Metric icon={CpuIcon} tone="accent" label="CPU" value={h.cpuPercent===null?"—":percent(h.cpuPercent)} detail={`${h.cores} cores · load ${h.load.toFixed(2)}`}/>
      <Metric icon={HardDrivesIcon} tone="info" label="Disk available" value={bytes(h.diskFree)} detail={`${bytes(h.diskTotal)} capacity`}/>
      <Metric icon={ClockIcon} tone="success" label="Host uptime" value={duration(h.uptime)} detail={`${o.services.length-unhealthy.length}/${o.services.length} services running`}/>
    </div>
    <div className={s.grid}>
      <div className={s.destination} id="admin-service-list" tabIndex={-1} role="region" aria-label="Monitored services">
        <Panel title="Services" detail={`${visible.length} of ${o.services.length} monitored`}>
          <div className={s.serviceFilters}>
            <AdminField label="Find a service"><input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Name or service ID"/></AdminField>
            <label><input type="checkbox" checked={onlyUnhealthy} onChange={event=>setOnlyUnhealthy(event.target.checked)}/> Needs attention only</label>
          </div>
          <BoardTable aria-label="Oracle services">
            <TableHeader><TableColumn isRowHeader>Name</TableColumn><TableColumn>Status</TableColumn><TableColumn>Memory</TableColumn><TableColumn>CPU</TableColumn><TableColumn>Uptime</TableColumn><TableColumn>Restarts</TableColumn></TableHeader>
            <TableBody renderEmptyState={()=>o.services.length?"No services match these filters.":"No services in this observation."}>
              {visible.map(service=><TableRow key={service.id}>
                <TableCell><button className={s.serviceLink} aria-controls="admin-service-logs" onClick={()=>navigate("server",{service:service.id,focus:"logs"})}>{service.name}<TerminalIcon size={14} aria-hidden="true"/></button><small className={s.unit}>{service.id}</small></TableCell>
                <TableCell><AdminBadge tone={isRunning(service)?"success":"danger"} dot>{service.state}<small>{service.detail}</small></AdminBadge></TableCell>
                <TableCell>{bytes(service.memoryBytes)}</TableCell><TableCell>{service.cpuPercent===undefined?"—":percent(service.cpuPercent)}</TableCell>
                <TableCell>{duration(service.uptime)}</TableCell><TableCell>{service.restarts??"—"}</TableCell>
              </TableRow>)}
            </TableBody>
          </BoardTable>
        </Panel>
      </div>
      <div className={s.destination} id="admin-service-logs" tabIndex={-1} role="region" aria-label="Service logs">
        <Panel title="Service logs" action={selected&&<AdminField label="Log service">
          <select value={selected.id} onChange={event=>navigate("server",{service:event.target.value})}>
            {o.services.map(service=><option key={service.id} value={service.id}>{service.name}</option>)}
          </select>
        </AdminField>}>
          {selected?<AdminLogs service={selected} streaming={!delayed} checkedAt={o.checkedAt}/>:<AdminEmpty title="No service logs available"/>}
        </Panel>
      </div>
      <Panel title="Memory history" detail="Host usage"><LineChart rows={o.history} metric="memory"/></Panel>
      <Panel title="CPU history" detail="Host usage"><LineChart rows={o.history} metric="cpu"/></Panel>
      <Panel title="Service memory footprint" detail="Latest observation"><AdminBars rows={o.services.filter(row=>row.memoryBytes!==null).map(row=>({label:row.name,value:Math.round((row.memoryBytes??0)/1024**2)}))}/><p className={s.footnote}>Resident memory in MB.</p></Panel>
      <Panel title="Service CPU usage" detail="Latest observation"><AdminBars rows={o.services.filter(row=>row.cpuPercent!==undefined).map(row=>({label:row.name,value:Number(row.cpuPercent!.toFixed(2))}))}/><p className={s.footnote}>CPU percentage by service. Values may span multiple cores.</p></Panel>
    </div>
  </div>;
}

export function AdminOperations({tab,snapshot,stale,error,serviceId,period,navigate}:{tab:AdminTab;snapshot:OperationsSnapshot|null;stale:boolean;error:boolean;serviceId:string|null;period:TrafficPeriod;navigate:AdminNavigate}){
  if(!snapshot)return <Panel title="Oracle observations"><AdminEmpty title="Observations unavailable" detail="Refresh to retry the server connection." icon={WarningCircleIcon}/></Panel>;
  const o=snapshot,d=o.deployment;
  if(tab==="server")return <ServerMonitoring snapshot={o} serviceId={serviceId} navigate={navigate} delayed={stale||error}/>;
  if(tab==="deployments")return <div className={s.root}><div className={s.metrics}><Metric icon={CloudIcon} tone="success" label="Running release" value={d.sha?.slice(0,7)||"—"} detail={`Production · ${d.activeSlot} slot`}/><Metric icon={ClockIcon} tone="accent" label="Last deployment" value={d.lastResult??"—"} detail={date(d.changedAt)}/><Metric icon={GitCommitIcon} tone="danger" label="Retained releases" value={String(d.releases.length)} detail={`${d.releases.filter(r=>r.state==="rollback").length} rollback candidate`}/><Metric icon={GitBranchIcon} tone="info" label="Tracked branches" value={String(d.branches.length)} detail={d.branch??"—"}/></div><div className={s.grid}><Panel title="Release history" detail={<a href="https://infirals.in" target="_blank" rel="noreferrer">Open website <ArrowUpRightIcon size={14} aria-hidden="true"/></a>} wide><BoardTable aria-label="Production release history"><TableHeader><TableColumn isRowHeader>Version</TableColumn><TableColumn>Built</TableColumn><TableColumn>Slot</TableColumn><TableColumn>State</TableColumn></TableHeader><TableBody>{d.releases.map(release=><TableRow key={release.sha}><TableCell><code title={release.sha}>{release.sha.slice(0,12)}</code></TableCell><TableCell>{date(release.createdAt)}</TableCell><TableCell>{release.slot??"—"}</TableCell><TableCell><AdminBadge tone={release.state==="active"?"success":release.state==="rollback"?"accent":"neutral"} dot>{release.state}</AdminBadge></TableCell></TableRow>)}</TableBody></BoardTable></Panel><Panel title="Branches" detail="Production mirror"><div className={s.branches}>{d.branches.map(branch=><div key={branch.name}><GitBranchIcon size={21} aria-hidden="true"/><div><strong>{branch.name}</strong><p>{branch.subject}</p><small><code>{branch.sha.slice(0,7)}</code> · {date(branch.at)}</small></div><AdminBadge tone={branch.sha===d.sha?"success":"neutral"} dot>{branch.sha===d.sha?"Running":"Tracked"}</AdminBadge></div>)}</div></Panel><Panel title="Commit history" detail={`${d.commits.length} commits`}><CommitHistory deployment={d}/></Panel></div></div>;
  if(tab==="analytics")return <div className={s.root}><AdminAnalytics traffic={o.traffic} period={period} onPeriod={next=>navigate("analytics",{period:next})}/></div>;
  return <div className={s.root}><AdminAlerts snapshot={o} stale={stale||error} navigate={navigate}/></div>;
}
