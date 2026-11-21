"use client";

import {ArrowRightIcon,CheckCircleIcon,ClockIcon,DatabaseIcon,ShieldCheckIcon,WarningCircleIcon} from "@phosphor-icons/react";
import type {OperationsSnapshot} from "@/lib/admin/operations";
import type {AdminNavigate} from "@/lib/admin/overview";
import {operationalFindings} from "@/lib/admin/findings";
import {AdminBadge,AdminButton,AdminMetric,AdminPanel,AdminProgress} from "./admin-ui";
import {formatBytes,formatDate} from "./admin-format";
import s from "./admin-insights.module.css";

export function AdminAlerts({snapshot:o,stale,navigate}:{snapshot:OperationsSnapshot;stale:boolean;navigate:AdminNavigate}){
  const critical=o.alerts.filter(row=>row.critical).length;
  const findings=operationalFindings(o);
  const backupIssues=findings.filter(row=>row.kind==="Backup");
  const backupObserved=!!o.backupCheck.checkedAt;
  const findingCount=o.alerts.length+backupIssues.length;
  const tone=stale?"warning":critical?"danger":findingCount||!backupObserved?"warning":"success";
  const summary=stale?"Showing the last available check":
    findingCount?"Operational findings need attention":
    backupObserved?"No findings in the latest checks":"Backup status unavailable";
  const memory=o.host.memoryUsed/o.host.memoryTotal*100;
  const disk=o.host.diskFree/o.host.diskTotal*100;
  const healthy=o.services.filter(row=>row.state==="active"&&row.detail!=="unhealthy").length;

  return <>
    <div className={s.metrics}>
      <AdminMetric label="Service & resource alerts" value={o.alerts.length} detail={`${critical} critical · ${o.alerts.length-critical} warnings`} icon={WarningCircleIcon} tone={critical?"danger":o.alerts.length?"warning":"neutral"}/>
      <AdminMetric label="Service health" value={`${healthy}/${o.services.length}`} detail="Process and health probes" icon={ShieldCheckIcon} tone={healthy===o.services.length?"success":"danger"}/>
      <AdminMetric label="Backup findings" value={backupObserved?backupIssues.length:"—"} detail={backupObserved?formatDate(o.backupCheck.checkedAt):"No check received"} icon={DatabaseIcon} tone={backupIssues.length?"warning":"neutral"}/>
      <AdminMetric label="Observation" value={stale?"Delayed":"Current"} detail={formatDate(o.checkedAt)} icon={ClockIcon} tone={stale?"warning":"success"}/>
    </div>
    <AdminPanel title="System health" detail={<AdminBadge tone={tone} dot>{stale?"Last known state":tone==="success"?"Monitored":"Needs attention"}</AdminBadge>}>
      <div className={s.alertBanner} data-tone={tone}>
        {tone==="success"?<CheckCircleIcon size={35} aria-hidden="true"/>:<WarningCircleIcon size={35} aria-hidden="true"/>}
        <div>
          <h3>{summary}</h3>
          <p>{o.alerts.length} service or resource alerts · {backupObserved?`${backupIssues.length} backup findings`:"No backup check received"}</p>
        </div>
      </div>
      {o.alerts.length>0&&<div className={s.issueList}>{findings.filter(row=>row.kind!=="Backup").map(row=><div key={row.code} className={s.issue}>
        <WarningCircleIcon size={21} aria-hidden="true"/>
        <div><strong>{row.message}</strong><code>{row.code}</code></div>
        <AdminBadge tone={row.critical?"danger":"warning"}>{row.critical?"Critical":"Warning"}</AdminBadge>
        <AdminButton variant="secondary" icon={ArrowRightIcon} onClick={()=>navigate(row.tab,row.destination)}>{row.destination.service?"Open logs":"View resources"}</AdminButton>
      </div>)}</div>}
    </AdminPanel>
    <div className={s.split}>
      <div id="admin-resource-thresholds" className={s.destination} tabIndex={-1} role="region" aria-label="Resource thresholds">
      <AdminPanel title="Resource thresholds">
        <div className={s.thresholds}>
          <div><header><span>Host memory</span><strong>{memory.toFixed(1)}%</strong></header><AdminProgress value={memory} label="Host memory" tone={memory>90?"warning":"success"}/><small>Warning above 90% · {formatBytes(o.host.memoryUsed)} in use</small></div>
          <div><header><span>Free disk space</span><strong>{disk.toFixed(1)}%</strong></header><AdminProgress value={disk} label="Free disk" tone={disk<15?"danger":"info"}/><small>Critical below 15% · {formatBytes(o.host.diskFree)} available</small></div>
          <div><header><span>Healthy services</span><strong>{healthy} / {o.services.length}</strong></header><AdminProgress value={healthy/Math.max(1,o.services.length)*100} label="Healthy services" tone={healthy===o.services.length?"success":"danger"}/><small>Website HTTP health, Minecraft listener and container status</small></div>
        </div>
      </AdminPanel>
      </div>
      <div id="admin-backup-monitor" className={s.destination} tabIndex={-1} role="region" aria-label="Backup monitor">
      <AdminPanel title="Backup monitor" icon={DatabaseIcon}>
        <div className={s.backupTop}>
          <div><strong>{backupObserved?backupIssues.length?"Needs attention":"Checks passed":"Not observed"}</strong><p>Latest result from the backup monitor</p></div>
          <AdminBadge tone={backupIssues.length?"warning":backupObserved?"success":"neutral"} dot>{o.backupCheck.status??"Unavailable"}</AdminBadge>
        </div>
        <div className={s.auditRow}><span>Last check</span><strong>{formatDate(o.backupCheck.checkedAt)}</strong></div>
        <div className={s.auditRow}><span>Reported findings</span><strong>{backupObserved?backupIssues.length:"—"}</strong></div>
        <div className={s.issueList}>{backupIssues.map((issue,index)=><div className={s.issue} key={issue.code+"-"+index}><WarningCircleIcon size={18} aria-hidden="true"/><div><strong>{issue.message}</strong><code>{issue.code}</code></div></div>)}</div>
      </AdminPanel>
      </div>
    </div>
  </>;
}
