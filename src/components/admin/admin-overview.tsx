"use client";

import Link from "next/link";
import {AdminComparisonChart} from "./admin-charts";
import {useState} from "react";
import {ArrowRightIcon,ArrowUpRightIcon,ArticleIcon,CheckCircleIcon,ChartBarIcon,WarningCircleIcon,CloudIcon,DatabaseIcon,GameControllerIcon,GaugeIcon,HardDrivesIcon,ShieldCheckIcon,SquaresFourIcon,UsersThreeIcon} from "@phosphor-icons/react";
import {canOpenEsports,canEditArticles} from "@/lib/esports/studio-permissions.mjs";
import {esportsGames} from "@/lib/esports/types";
import type {AdminNavigate,AdminOverview} from "@/lib/admin/overview";
import type {OperationsSnapshot} from "@/lib/admin/operations";
import {operationalFindings} from "@/lib/admin/findings";
import {responseSummary,trafficForPeriod,type TrafficPeriod} from "@/lib/admin/traffic-period";
import {AdminBadge,AdminButton,AdminEmpty,AdminLineChart,AdminMetric,AdminPanel,AdminProgress,AdminDistribution,AdminRequestsChart,AdminTrendBadge} from "./admin-ui";
import {formatBytes as bytes,formatDate as date,formatNumber} from "./admin-format";
import s from "./admin-cream.module.css";

export function AdminOverviewContent({tab,data,snapshot:o,connected,navigate}:{tab:"overview"|"data";data:AdminOverview;snapshot:OperationsSnapshot|null;connected:boolean;navigate:AdminNavigate}){
  const [period,setPeriod]=useState<TrafficPeriod>("today"),traffic=o?trafficForPeriod(o.traffic,period):undefined;
  const studioAllowed=canOpenEsports(data.role),memory=data.server?data.server.memoryUsed/data.server.memoryTotal*100:0;
  const healthy=o?.services.filter(row=>row.state==="active"&&row.detail!=="unhealthy").length??0;
  const articles=data.articles;
  const contentRows=articles?[{label:"News",value:articles.news},{label:"Guides",value:articles.guides},{label:"Blog",value:articles.blogs}]:[];
  const articleError=<AdminEmpty title="Published articles unavailable" detail="Refresh to retry loading published content."/>;
  const workspacePanel=<AdminPanel title="Workspaces" icon={SquaresFourIcon}>{data.studio&&<div className={s.workspaceSummary}><span><strong>{data.studio.counts.ongoing}</strong> ongoing events</span><AdminBadge tone="success" dot>{data.studio.counts.published} published</AdminBadge></div>}<div className={s.quickWorkspaces}>
    <Link className={s.workspace} href={studioAllowed?"/admin/esports":"/esports"}><span className={s.workspaceIcon}><GameControllerIcon size={24} aria-hidden="true"/></span><div><h3>Esport Studio</h3><small className={s.workspaceScope}>Events, live matches & rankings</small><p>{data.studio?`${data.studio.counts.total} events · ${data.studio.counts.published} published`:"Public esports"}</p></div><ArrowUpRightIcon size={20} aria-hidden="true"/></Link>
    <Link href={canEditArticles(data.role)?"/admin/articles":"/news"} className={s.workspace}><span className={s.workspaceIcon} data-tone="rose"><ArticleIcon size={24} aria-hidden="true"/></span><div><h3>Article Room</h3><small className={s.workspaceScope}>News, guides & editorial</small><p>{canEditArticles(data.role)?"Browse articles and open the editor":"Browse published news"}</p></div><ArrowUpRightIcon size={20} aria-hidden="true"/></Link>
  </div></AdminPanel>;
  const contentPanel=<AdminPanel title="Published content" icon={ArticleIcon} detail={articles?<AdminBadge>{articles.total} articles</AdminBadge>:undefined}>{articles?<AdminDistribution rows={contentRows} label="Published articles" onSelect={name=>{window.location.href=name==="News"?"/news":name==="Guides"?"/guides":"/blog";}}/>:articleError}</AdminPanel>;
  const recentPanel=<AdminPanel title="Latest event updates" icon={GameControllerIcon} action={studioAllowed?<Link className={s.smallLink} href="/admin/esports">View Studio <ArrowUpRightIcon size={14} aria-hidden="true"/></Link>:undefined}>
    {data.studio?.recent.length?<><div className={s.eventSummary}><span><strong>{data.studio.counts.total}</strong> events in the registry</span><AdminBadge tone="accent">{data.studio.counts.upcoming} upcoming</AdminBadge></div><div className={s.eventList}>{data.studio.recent.map(event=><Link href={studioAllowed?`/admin/esports?event=${encodeURIComponent(event.id)}`:"/esports"} key={event.id}><span className={s.eventMark}><GameControllerIcon size={20} aria-hidden="true"/></span><div><strong>{event.name}</strong><small>{esportsGames.find(game=>game.id===event.game)?.label??event.game} · {date(event.updatedAt)}</small></div><AdminBadge tone={event.status==="ongoing"?"success":"neutral"}>{event.status}</AdminBadge></Link>)}</div></>:<AdminEmpty title="No event updates" detail="No recent events are available for your account."/>}
  </AdminPanel>;
  const connectionsPanel=<AdminPanel title="Connections" icon={CloudIcon}><div className={s.connections}>{[
    {label:"Esports database",detail:"Supabase PostgreSQL",ready:!!data.studio},
    {label:"Profile media",detail:"Oracle disk storage",ready:!!data.media},
    {label:"Server observations",detail:o?date(o.checkedAt):"Not available",ready:connected},
    {label:"Traffic analysis",detail:"Nginx access logs",ready:!!o?.traffic},
  ].map(item=><div key={item.label}><span><strong>{item.label}</strong><small>{item.detail}</small></span><AdminBadge tone={item.ready?"success":"warning"} dot>{item.ready?"Connected":"Unavailable"}</AdminBadge></div>)}</div></AdminPanel>;

  if(tab==="data")return <><div className={s.metrics}><AdminMetric label="Member profiles" value={data.members??"—"} detail="Registered accounts" icon={UsersThreeIcon}/><AdminMetric label="Published articles" value={articles?.total??"—"} detail={articles?"News, guides and blogs":"Published content unavailable"} icon={ArticleIcon} tone="danger"/><AdminMetric label="Profile media" value={bytes(data.media?.bytes)} detail={data.media?`${data.media.files} files on Oracle`:"Unavailable"} icon={HardDrivesIcon} tone="success"/><AdminMetric label="Studio staff" value={data.studio?.staff??"—"} detail="Assigned Studio members" icon={ShieldCheckIcon} tone="info"/></div><div className={s.twoColumns}><div className={s.stack}><AdminPanel title="Published formats">{articles?<AdminComparisonChart rows={contentRows.map(row=>({label:row.label,articles:row.value}))} series={[{key:"articles",label:"Published articles"}]} label="Published articles"/>:articleError}</AdminPanel>{workspacePanel}<AdminPanel title="Data registry" icon={DatabaseIcon}><div className={s.dataRows}>{[["Member profiles",data.members??"Unavailable"],["News articles",articles?.news??"Unavailable"],["Guides",articles?.guides??"Unavailable"],["Blog posts",articles?.blogs??"Unavailable"],["Studio events",data.studio?.counts.total??"Unavailable"],["Profile media files",data.media?.files??"Unavailable"]].map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div></AdminPanel></div><div className={s.stack}>{connectionsPanel}</div></div></>;

  const findings=o?operationalFindings(o):[];
  const today=o?responseSummary(o.traffic,"today"):null;
  const lastHour=o?responseSummary(o.traffic,"hour"):null;
  const attention=<AdminPanel title="Needs attention" icon={WarningCircleIcon}
    action={<div className={s.attentionActions}>
      {o&&<AdminBadge tone={findings.length?"warning":connected&&o.backupCheck.checkedAt?"success":"neutral"}>
        {findings.length?`${findings.length} findings`:connected&&o.backupCheck.checkedAt?"No findings":"Status unavailable"}
      </AdminBadge>}
      <AdminButton variant="secondary" icon={ArrowRightIcon} onClick={()=>navigate("alerts")}>View alerts</AdminButton>
    </div>}>
    {findings.length?<ul className={s.findingList}>
      {findings.slice(0,3).map((row,index)=><li key={row.code+"-"+index}>
        <button type="button" onClick={()=>navigate(row.tab,row.destination)}>
          <span><small>{row.kind}</small><strong>{row.message}</strong></span>
          <AdminBadge tone={row.critical?"danger":"warning"}>{row.critical?"Critical":"Warning"}</AdminBadge>
          <ArrowRightIcon size={16} aria-hidden="true"/>
        </button>
      </li>)}
    </ul>:connected&&o?.backupCheck.checkedAt?
      <div className={s.healthySummary}><CheckCircleIcon size={20} aria-hidden="true"/><span>No service, resource or backup findings in the latest checks.</span></div>:
      <AdminEmpty title={connected?"Backup status unavailable":"Health observations unavailable"} detail={connected?"No backup check has been received.":"Refresh to check for new observations."}/>}
    {today&&<div className={s.responseHealth}>
      <div>
        <strong>HTTP 5xx responses</strong>
        <p>{lastHour?`${formatNumber(lastHour.errors)} in the last hour · `:""}{formatNumber(today.errors)} today</p>
        {(today.partial||lastHour?.partial)&&<small>Counts use available logs.</small>}
      </div>
      <AdminButton variant="secondary" icon={ArrowRightIcon} onClick={()=>navigate("analytics",{focus:"responses",period:lastHour?.errors?"hour":"today"})}>Inspect responses</AdminButton>
    </div>}
  </AdminPanel>;

  return <>
    <div className={s.overviewLead}>{data.privileged&&attention}{workspacePanel}</div>
    <div className={s.metrics}>
    <AdminMetric label="Community" value={data.members??"—"} change={<AdminTrendBadge trend={data.trends.members}/>} detail="Registered member profiles" icon={UsersThreeIcon}/>
    <AdminMetric label="Published articles" value={articles?.total??"—"} change={<AdminTrendBadge trend={data.trends.articles}/>} detail={articles?"News, guides and blogs":"Published content unavailable"} icon={ArticleIcon} tone="danger"/>
    <AdminMetric label="Esports events" value={data.studio?.counts.total??"—"} change={<AdminTrendBadge trend={data.trends.events}/>} detail={data.studio?`${data.studio.counts.published} published versions`:"Database unavailable"} icon={GameControllerIcon} tone="success"/>
    <AdminMetric label="Profile storage" value={bytes(data.media?.bytes)} detail={data.media?`${data.media.files} files on Oracle`:"Storage unavailable"} icon={HardDrivesIcon} tone="info" footer={<button className={s.inlineAction} onClick={()=>navigate("data")} disabled={!data.privileged}>View storage <ArrowRightIcon size={13} aria-hidden="true"/></button>}/>
  </div>
  {data.privileged&&<div className={s.twoColumns}><AdminPanel title="Traffic & requests" icon={ChartBarIcon} detail={<AdminBadge tone={connected?"accent":"warning"}>{connected?"Nginx access logs":o?"Last available logs":"Logs unavailable"}</AdminBadge>}>{o?<AdminRequestsChart traffic={o.traffic} period={period} onPeriod={setPeriod}/>:<AdminEmpty title="Traffic not available" detail="Refresh to retry the access-log connection."/>}<div className={s.inlineMetrics}><div><small>HTTP requests</small><strong>{traffic?.requests.toLocaleString("en-IN")??"—"}</strong></div><div><small>Unique clients</small><strong>{traffic?.uniqueClients.toLocaleString("en-IN")??"—"}</strong></div><div><small>Server errors</small><strong>{traffic?(traffic.statuses["5xx"]??0):"—"}</strong></div></div><p className={s.footnote}>Includes automated traffic, API calls and static files.</p></AdminPanel><AdminPanel title="Service health" icon={GaugeIcon} action={<button className={s.inlineAction} onClick={()=>navigate("server",{focus:"services"})}>View services <ArrowUpRightIcon size={14} aria-hidden="true"/></button>}>{o?<><AdminDistribution rows={[{label:"Running",value:healthy},{label:"Needs attention",value:o.services.length-healthy}]} label="Services" onSelect={()=>navigate("server",{focus:"services"})}/><div className={s.healthRows}>{o.services.filter(row=>["Website","Database","Storage API","Minecraft"].includes(row.name)).map(row=><div key={row.id}><span>{row.name}</span><AdminBadge tone={row.state==="active"&&row.detail!=="unhealthy"?"success":"danger"} dot>{row.detail==="unhealthy"?"Unhealthy":row.state==="active"?"Running":row.state}</AdminBadge></div>)}</div></>:<AdminEmpty title="No service observations"/>}</AdminPanel></div>}
  <div className={s.twoColumns}><div className={s.stack}>{recentPanel}</div><div className={s.stack}>{contentPanel}{data.privileged&&<AdminPanel title="Oracle server" icon={HardDrivesIcon}>{data.server?<><div className={s.hostHeadline}><span><strong>{bytes(data.server.memoryUsed)}</strong> / {bytes(data.server.memoryTotal)}</span><AdminBadge tone={memory>90?"warning":"success"} dot>{memory.toFixed(1)}% RAM</AdminBadge></div>{o?<AdminLineChart rows={o.history.map(row=>({at:row.at,value:row.memory}))} label="Host memory"/>:<AdminProgress value={memory} label="Host memory usage"/>}<div className={s.hostStats}><div><span>CPU</span><strong>{o?.host.cpuPercent?.toFixed(1)??"—"}%</strong></div><div><span>Free disk</span><strong>{bytes(data.server.diskFree)}</strong></div><div><span>Load / {data.server.cores} cores</span><strong>{data.server.load?.toFixed(2)??"—"}</strong></div></div><button className={s.inlineAction} onClick={()=>navigate("server")}>Open server monitoring <ArrowUpRightIcon size={13} aria-hidden="true"/></button></>:<AdminEmpty title="Server readings unavailable"/>}</AdminPanel>}</div></div></>;
}
