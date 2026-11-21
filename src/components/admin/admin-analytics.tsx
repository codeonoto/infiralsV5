"use client";

import {ArrowUpRightIcon,ChartBarIcon,GlobeIcon,NetworkIcon,UsersThreeIcon,WarningCircleIcon} from "@phosphor-icons/react";
import type {OperationsSnapshot} from "@/lib/admin/operations";
import {responseSummary,trafficForPeriod,trafficPeriods,type TrafficPeriod} from "@/lib/admin/traffic-period";
import {AdminBadge,AdminDistribution,AdminEmpty,AdminMetric,AdminPanel,AdminRequestsChart} from "./admin-ui";
import {AdminRankChart} from "./admin-charts";
import {BoardTable,TableBody,TableCell,TableColumn,TableHeader,TableRow} from "./board-table";
import {formatBytes,formatNumber} from "./admin-format";
import s from "./admin-insights.module.css";

export function AdminAnalytics({traffic,period,onPeriod}:{traffic:OperationsSnapshot["traffic"];period:TrafficPeriod;onPeriod:(period:TrafficPeriod)=>void}){
  const window=trafficForPeriod(traffic,period);
  const responses=responseSummary(traffic,period);
  const label=trafficPeriods[period];
  const coverage=!window?"Window unavailable":window.partial?"Partial log coverage":label;

  return <>
    <AdminPanel title="Requests" icon={ChartBarIcon} detail={<AdminBadge tone={!window||window.partial?"warning":"neutral"}>{coverage}</AdminBadge>}>
      <AdminRequestsChart traffic={traffic} period={period} onPeriod={onPeriod}/>
    </AdminPanel>
    {window&&responses&&<>
      <div className={s.metrics}>
        <AdminMetric label="Client errors" value={formatNumber(window.statuses["4xx"]??0)} detail="HTTP 4xx responses" icon={WarningCircleIcon}/>
        <AdminMetric label="Unique clients" value={formatNumber(window.uniqueClients)} detail="Distinct network addresses" icon={UsersThreeIcon} tone="success"/>
        <AdminMetric label="Transferred" value={formatBytes(window.bytesSent)} detail="Response bytes in available logs" icon={NetworkIcon} tone="info"/>
        <AdminMetric label="Server errors" value={formatNumber(responses.errors)} detail={responses.rate===null?"No recorded requests":`${responses.rate.toFixed(1)}% of recorded requests`} icon={WarningCircleIcon} tone={responses.errors?"warning":"neutral"}/>
      </div>
      <div className={s.split}>
        <div id="admin-response-status" className={s.destination} tabIndex={-1} role="region" aria-label="Response status">
          <AdminPanel title="Response status" detail={coverage}>
            <AdminDistribution label="Responses" rows={Object.entries(window.statuses).sort().map(([label,value])=>({label,value,color:label==="5xx"?"#e65271":label==="4xx"?"#eea33e":label==="2xx"?"#11ae83":"#5b95df"}))}/>
            <h3>5xx by route group</h3>
            {!window.serverErrorPaths?<AdminEmpty title="Route breakdown unavailable" detail="This observation contains response totals only."/>:
              !window.serverErrorPaths.length?<p className={s.description}>No HTTP 5xx responses in the available logs for this period.</p>:
              <BoardTable aria-label="HTTP 5xx by route group">
                <TableHeader><TableColumn isRowHeader>Route group</TableColumn><TableColumn>5xx responses</TableColumn></TableHeader>
                <TableBody>{window.serverErrorPaths.map(row=><TableRow key={row.path}>
                  <TableCell><code>{row.path}</code></TableCell><TableCell>{formatNumber(row.errors)}</TableCell>
                </TableRow>)}</TableBody>
              </BoardTable>}
          </AdminPanel>
        </div>
        <AdminPanel title="Client devices" detail={coverage}><AdminDistribution label="Requests" rows={Object.entries(window.devices).map(([label,value])=>({label,value}))}/></AdminPanel>
      </div>
      <AdminPanel title="Top requested endpoints" icon={GlobeIcon} detail={<AdminBadge>{label}</AdminBadge>}>
        <p className={s.description}>Includes API calls, static files and automated traffic.</p>
        <BoardTable aria-label="Requested endpoints">
          <TableHeader><TableColumn isRowHeader>Endpoint</TableColumn><TableColumn>Requests</TableColumn><TableColumn>Traffic share</TableColumn></TableHeader>
          <TableBody renderEmptyState={()=>"No requests recorded in this period."}>{window.paths.map(row=><TableRow key={row.path}>
            <TableCell><span className={s.endpoint}><GlobeIcon size={16} aria-hidden="true"/><code>{row.path}</code>{/^\/(?![\/\\])/.test(row.path)&&!row.path.includes("*")&&!row.path.includes("[")&&
              <a href={row.path} target="_blank" rel="noreferrer" aria-label={`Open ${row.path}`}><ArrowUpRightIcon size={13} aria-hidden="true"/></a>}</span></TableCell>
            <TableCell>{formatNumber(row.requests)}</TableCell>
            <TableCell><div className={s.share}><span style={{width:`${row.requests/Math.max(1,window.requests)*100}%`}}/><strong>{(row.requests/Math.max(1,window.requests)*100).toFixed(1)}%</strong></div></TableCell>
          </TableRow>)}</TableBody>
        </BoardTable>
      </AdminPanel>
      <AdminPanel title="Referring hosts" detail={label}><AdminRankChart rows={window.referrers.map(row=>({label:row.host,value:row.requests}))}/></AdminPanel>
    </>}
  </>;
}
