"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import {useEffect,useRef,useState,useTransition} from "react";
import {useRouter,useSearchParams} from "next/navigation";
import {ArrowClockwiseIcon,ArrowRightIcon,ArrowUpRightIcon,BellIcon,ChartBarIcon,CloudIcon,DatabaseIcon,GaugeIcon,HouseIcon,MagnifyingGlassIcon,SquaresFourIcon,StackIcon,ShieldCheckIcon,XIcon,type Icon} from "@phosphor-icons/react";
import {BrandLogo} from "@/components/brand-logo";
import {AdminTopbar} from "./admin-topbar";
import {useAdminAppearance,AdminAppearanceContext} from "./use-admin-appearance";
import a from "./admin-appearance.module.css";
import type {AdminDestination,AdminOverview,AdminTab} from "@/lib/admin/overview";
import {AdminOperations} from "./admin-operations";
import {AdminOverviewContent} from "./admin-overview";
import {AdminBadge,AdminButton} from "./admin-ui";
import {formatDate} from "./admin-format";
import {adminSans,adminMono} from "./admin-fonts";
import {useOperations} from "./use-operations";
import {readTrafficPeriod} from "@/lib/admin/traffic-period";
import s from "./admin-cream.module.css";

const navigation:{id:AdminTab;label:string;icon:Icon}[]=[
  {id:"overview",label:"Overview",icon:SquaresFourIcon},
  {id:"data",label:"Data overview",icon:DatabaseIcon},
  {id:"deployments",label:"Deployments",icon:CloudIcon},
  {id:"server",label:"Server monitoring",icon:GaugeIcon},
  {id:"analytics",label:"Web analytics",icon:ChartBarIcon},
  {id:"alerts",label:"Alerts",icon:BellIcon},
  {id:"access",label:"Access & roles",icon:ShieldCheckIcon},
  {id:"components",label:"Components",icon:StackIcon},
];
const groups=[
  {label:"Dashboard",ids:["overview","data","analytics"]},
  {label:"Infrastructure",ids:["deployments","server","alerts"]},
  {label:"Administration",ids:["access","components"]},
];
const AdminAccess=dynamic(()=>import("./admin-access").then(module=>module.AdminAccess));
const AdminComponents=process.env.NODE_ENV==="development"
  ?dynamic(()=>import("./admin-components").then(module=>module.AdminComponents))
  :null;

export function AdminDashboard({data:initialData}:{data:AdminOverview}){
  const search=useRef<HTMLInputElement>(null),router=useRouter();
  const params=useSearchParams(),section=params.get("section"),focus=params.get("focus"),service=params.get("service");
  const trafficPeriod=readTrafficPeriod(params.get("period"));
  const appearance=useAdminAppearance();
  const observations=useOperations(initialData.operations,initialData.privileged,initialData.checkedAt),operations=observations.snapshot;
  const data={...initialData,server:operations?.host??initialData.server,media:operations?.media??initialData.media};
  const [query,setQuery]=useState(""),[pending,startTransition]=useTransition(),[manualRefresh,setManualRefresh]=useState(false);
  const allowedNav=navigation.filter(item=>
    (data.privileged||item.id==="overview"||item.id==="access")&&(item.id!=="components"||AdminComponents!==null));
  const current=allowedNav.find(item=>item.id===section)??allowedNav[0];
  const active=current.id;
  const results=query.trim()?allowedNav.filter(item=>item.label.toLowerCase().includes(query.trim().toLowerCase())):[];
  const connected=!!operations&&!observations.stale&&!observations.error;
  const findingCount=operations?operations.alerts.length+operations.backupCheck.issues.length:0;
  const observationLabel=!operations?"Observations unavailable":observations.error?"Refresh failed":observations.stale?"Observations delayed":"Observations current";
  const anchor=active==="server"?(focus==="logs"?"admin-service-logs":focus==="services"?"admin-service-list":null):
    active==="alerts"?(focus==="backups"?"admin-backup-monitor":focus==="resources"?"admin-resource-thresholds":null):
      active==="analytics"&&focus==="responses"?"admin-response-status":null;
  const hasSnapshot=!!operations;

  function navigate(tab:AdminTab,destination?:AdminDestination){
    setQuery("");
    const url=new URL(window.location.href);
    url.hash="";
    url.searchParams.delete("focus");
    url.searchParams.delete("service");
    url.searchParams.delete("period");
    if(tab==="overview")url.searchParams.delete("section");
    else url.searchParams.set("section",tab);
    if(destination?.focus)url.searchParams.set("focus",destination.focus);
    if(destination?.service)url.searchParams.set("service",destination.service);
    if(destination?.period&&destination.period!=="today")url.searchParams.set("period",destination.period);
    const sameLocation=url.href===window.location.href;
    if(!sameLocation)window.history.pushState(null,"",url);
    if(!destination?.focus&&(!(destination?.service||destination?.period)||active!==tab))window.scrollTo({top:0,behavior:"instant"});
    if(destination?.focus&&anchor&&sameLocation){
      const target=document.getElementById(anchor);
      target?.scrollIntoView({block:"start",behavior:"instant"});
      target?.focus({preventScroll:true});
    }
  }
  useEffect(()=>{
    if(!anchor||!hasSnapshot)return;
    const target=document.getElementById(anchor);
    target?.scrollIntoView({block:"start",behavior:"instant"});
    target?.focus({preventScroll:true});
  },[anchor,hasSnapshot,service]);
  async function refresh(){
    if(manualRefresh||pending)return;
    setManualRefresh(true);
    try{await observations.refresh();startTransition(()=>router.refresh());}finally{setManualRefresh(false);}
  }
  useEffect(()=>{
    function shortcut(event:KeyboardEvent){
      const target=event.target as HTMLElement;
      if((event.key==="/"&&!target.closest("input,textarea,[contenteditable=true]"))||((event.metaKey||event.ctrlKey)&&event.key==="k")){event.preventDefault();search.current?.focus();}
      if(event.key==="Escape")setQuery("");
    }
    window.addEventListener("keydown",shortcut);return()=>window.removeEventListener("keydown",shortcut);
  },[]);

  const healthy=connected&&findingCount===0&&operations?.backupCheck.status==="ok";
  const brand=<><span className={s.brandMark}><BrandLogo decorative/></span><span><strong>Infirals<i className={s.brandStatus} data-healthy={healthy} aria-label={healthy?"Services healthy":"Service status needs attention"}/></strong><small>Admin console</small></span><span className={s.version} title={`Live release ${operations?.deployment.sha??"unavailable"}`}>{operations?.deployment.sha?.slice(0,7)??"—"}</span></>;
  const sectionOptions=groups.flatMap(group=>allowedNav.filter(item=>group.ids.includes(item.id)).map(item=>({
    ...item,group:group.label,count:item.id==="alerts"?findingCount:undefined,
  })));
  return <AdminAppearanceContext.Provider value={appearance}><div className={`${adminSans.variable} ${adminMono.variable} ${s.shell} ${a.appearance} ${a.sectioned}`} data-mode={appearance.mode} style={appearance.style}>
    <aside className={`${s.sidebar} ${a.sectionSidebar}`} aria-label="Admin navigation">
      <Link href="/admin" className={s.brand} aria-label="INFIRALS Admin home">{brand}</Link>
      <nav aria-label="Admin sections">
        {groups.filter(group=>allowedNav.some(item=>group.ids.includes(item.id))).map(group=><div key={group.label}>
          <p className={a.category}>{group.label}</p>
          {allowedNav.filter(item=>group.ids.includes(item.id)).map(item=><button type="button" key={item.id}
            aria-current={active===item.id?"page":undefined}
            aria-label={item.id==="alerts"&&findingCount>0?`Alerts, ${findingCount} findings`:undefined}
            onClick={()=>navigate(item.id)}>
            <item.icon size={19} aria-hidden="true"/><span>{item.label}</span>
            {item.id==="alerts"&&findingCount>0&&<span className={s.alertCount} aria-hidden="true">{findingCount}</span>}
          </button>)}
        </div>)}
      </nav>
      <div className={s.sidebarFoot}><Link href="/"><HouseIcon size={17} aria-hidden="true"/>Back to website<ArrowUpRightIcon size={14} aria-hidden="true"/></Link></div>
    </aside>
    <AdminTopbar data={data} brand={brand} mode={appearance.mode} theme={appearance.style} section={active} sections={sectionOptions}
      onSectionChange={id=>navigate(id as AdminTab)} onModeChange={appearance.changeMode}>
      <div className={s.search}><MagnifyingGlassIcon size={17} aria-hidden="true"/><input ref={search} aria-label="Search admin sections" type="search" value={query} onChange={event=>setQuery(event.target.value)} onKeyDown={event=>{
        if(event.key==="Enter"&&!event.nativeEvent.isComposing&&results[0]){
          event.preventDefault();navigate(results[0].id);
        }
      }} placeholder="Search console…" autoComplete="off"/>{query?<button type="button" className={s.clearSearch} aria-label="Clear search" onClick={()=>{setQuery("");search.current?.focus();}}><XIcon size={13} aria-hidden="true"/></button>:<kbd>/</kbd>}{query&&<div className={s.searchResults}>{results.length?results.map(item=><button key={item.id} type="button" onClick={()=>navigate(item.id)}><item.icon size={16} aria-hidden="true"/>{item.label}<ArrowRightIcon size={15} aria-hidden="true"/></button>):<p>No sections match “{query}”.</p>}</div>}</div>
    </AdminTopbar>
    <main id="main" className={`${s.main} ${a.sectionMain}`}>
      {active!=="access"&&active!=="components"?<div className={s.pageTitle}>
        <div className={s.pageHeading}>
          <h1>{active==="overview"?"Operations dashboard":current.label}</h1>
          {data.privileged&&<div className={s.observationStatus}>
            <span role="status"><AdminBadge tone={connected?"success":"warning"} dot>{observationLabel}</AdminBadge></span>
            {operations&&<span>Last observation <time dateTime={operations.checkedAt}>{formatDate(operations.checkedAt)}</time></span>}
          </div>}
        </div>
        <AdminButton icon={ArrowClockwiseIcon} className={s.refreshButton} aria-busy={manualRefresh||pending} disabled={manualRefresh||pending} onClick={()=>{void refresh();}}>{manualRefresh||pending?"Refreshing…":"Refresh data"}</AdminButton>
      </div>:<h1 className={s.visuallyHidden}>{current.label}</h1>}
      <div className={s.content}>{active==="access"?<AdminAccess role={data.role}/>:active==="components"&&AdminComponents?<AdminComponents data={data} snapshot={operations}/>:active==="overview"?<div className={s.overviewGrid}><AdminOverviewContent tab="overview" data={data} snapshot={operations} connected={connected} navigate={navigate}/></div>:active==="data"?<AdminOverviewContent tab="data" data={data} snapshot={operations} connected={connected} navigate={navigate}/>:<AdminOperations tab={active} snapshot={operations} stale={observations.stale} error={observations.error} serviceId={service} period={trafficPeriod} navigate={navigate}/>}</div>
    </main>
  </div></AdminAppearanceContext.Provider>;
}
