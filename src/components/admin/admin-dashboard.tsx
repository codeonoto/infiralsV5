"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import {useEffect,useRef,useState,useTransition,type ReactNode} from "react";
import {useRouter} from "next/navigation";
import {ArrowClockwiseIcon,ArrowRightIcon,ArrowUpRightIcon,BellIcon,ChartBarIcon,CloudIcon,DatabaseIcon,GaugeIcon,HouseIcon,MagnifyingGlassIcon,SquaresFourIcon,StackIcon,ShieldCheckIcon,XIcon,UsersThreeIcon,ImagesIcon,GlobeIcon,EnvelopeIcon,StorefrontIcon,HourglassIcon,type Icon} from "@phosphor-icons/react";
import {BrandLogo} from "@/components/brand-logo";
import {AdminTopbar} from "./admin-topbar";
import {useAdminAppearance,AdminAppearanceContext} from "./use-admin-appearance";
import a from "./admin-appearance.module.css";
import type {AdminOverview,AdminTab} from "@/lib/admin/overview";
import {AdminOperations} from "./admin-operations";
import {AdminOverviewContent} from "./admin-overview";
import {AdminButton} from "./admin-ui";
import {adminSans,adminMono} from "./admin-fonts";
import {useOperations} from "./use-operations";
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
const futureSections=[{label:"Community",icon:UsersThreeIcon},{label:"Media library",icon:ImagesIcon},{label:"SEO & discovery",icon:GlobeIcon},{label:"Email & updates",icon:EnvelopeIcon},{label:"Store",icon:StorefrontIcon}];
const AdminAccess=dynamic(()=>import("./admin-access").then(module=>module.AdminAccess));
const AdminComponents=dynamic(()=>import("./admin-components").then(module=>module.AdminComponents));

export function AdminDashboard({data:initialData,initialTab="overview",children}:{data:AdminOverview;initialTab?:AdminTab;children?:ReactNode}){
  const search=useRef<HTMLInputElement>(null),sections=useRef<HTMLElement>(null),router=useRouter();
  const appearance=useAdminAppearance();
  const [future,setFuture]=useState<string|null>(null);
  const observations=useOperations(initialData.operations,initialData.privileged,initialData.checkedAt),operations=observations.snapshot;
  const data={...initialData,server:operations?.host??initialData.server,media:operations?.media??initialData.media};
  const [active,setActive]=useState<AdminTab>(data.privileged||initialTab==="access"?initialTab:"overview"),[query,setQuery]=useState(""),[pending,startTransition]=useTransition(),[manualRefresh,setManualRefresh]=useState(false);
  const allowedNav=navigation.filter(item=>data.privileged||["overview","access"].includes(item.id));
  const results=query.trim()?allowedNav.filter(item=>item.label.toLowerCase().includes(query.trim().toLowerCase())):[];
  const connected=!!operations&&!observations.stale&&!observations.error;

  function navigate(tab:AdminTab){
    if(children){router.push(tab==="overview"?"/admin":`/admin?section=${tab}`);return;}
    setFuture(null);setActive(tab);setQuery("");window.scrollTo({top:0,behavior:"instant"});
    const url=new URL(window.location.href);url.hash="";if(tab==="overview")url.searchParams.delete("section");else url.searchParams.set("section",tab);window.history.replaceState(null,"",url);
  }
  useEffect(()=>{
    const nav=sections.current;
    if(nav&&nav.scrollWidth>nav.clientWidth)nav.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({block:"nearest",inline:"nearest",behavior:"instant"});
  },[active]);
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

  const healthy=connected&&operations?.alerts.length===0&&operations?.backupCheck.issues.length===0;
  const brand=<><span className={s.brandMark}><BrandLogo decorative/></span><span><strong>Infirals<i className={s.brandStatus} data-healthy={healthy} aria-label={healthy?"Services healthy":"Service status needs attention"}/></strong><small>Admin console</small></span><span className={s.version} title={`Live release ${operations?.deployment.sha??"unavailable"}`}>{operations?.deployment.sha?.slice(0,7)??"—"}</span></>;
  return <AdminAppearanceContext.Provider value={appearance}><div className={`${adminSans.variable} ${adminMono.variable} ${s.shell} ${a.appearance}`} data-mode={appearance.mode} style={appearance.style}>
    <aside className={s.sidebar} aria-label="Admin navigation">
      <Link href="/admin" className={s.brand} aria-label="INFIRALS Admin home">{brand}</Link>
      <nav ref={sections} aria-label="Admin sections">{[{label:"Dashboard",ids:["overview","data","analytics"]},{label:"Infrastructure",ids:["deployments","server","alerts"]},{label:"Administration",ids:["access"]}].filter(group=>allowedNav.some(item=>group.ids.includes(item.id))).map(group=><div key={group.label}><p className={a.category}>{group.label}</p>{allowedNav.filter(item=>group.ids.includes(item.id)).map(item=><button type="button" key={item.id} aria-current={!future&&!children&&active===item.id?"page":undefined} onClick={()=>navigate(item.id)}><item.icon size={19} aria-hidden="true"/><span>{item.label}</span>{item.id==="alerts"&&!!operations?.alerts.length&&<span className={s.alertCount}>{operations.alerts.length}</span>}</button>)}</div>)}{data.privileged&&<div><p className={a.category}>Website & community</p>{futureSections.map(item=><button key={item.label} type="button" aria-current={future===item.label?"page":undefined} onClick={()=>{setFuture(item.label);setQuery("");}}><item.icon size={19} aria-hidden="true"/><span>{item.label}</span><span className={a.futureTag}>Soon</span></button>)}</div>}</nav>
      <div className={s.sidebarFoot}><Link href="/"><HouseIcon size={17} aria-hidden="true"/>Back to website<ArrowUpRightIcon size={14} aria-hidden="true"/></Link></div>
    </aside>
    <AdminTopbar data={data} brand={brand} mode={appearance.mode} onModeChange={appearance.changeMode}>
      <div className={s.search}><MagnifyingGlassIcon size={17} aria-hidden="true"/><input ref={search} aria-label="Search admin sections" type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search console…" autoComplete="off"/>{query?<button type="button" className={s.clearSearch} aria-label="Clear search" onClick={()=>{setQuery("");search.current?.focus();}}><XIcon size={13} aria-hidden="true"/></button>:<kbd>/</kbd>}{query&&<div className={s.searchResults}>{results.length?results.map(item=><button key={item.id} type="button" onClick={()=>navigate(item.id)}><item.icon size={16} aria-hidden="true"/>{item.label}<ArrowRightIcon size={15} aria-hidden="true"/></button>):<p>No sections match “{query}”.</p>}</div>}</div>
    </AdminTopbar>
    <main id="main" className={s.main}>
      {future?<div className={a.coming}><HourglassIcon size={48} aria-hidden="true"/><h1>{future}</h1><h2>Coming soon</h2></div>:children??<>
      {active!=="access"&&active!=="components"?<div className={s.pageTitle}><h1>{active==="overview"?"Operations dashboard":navigation.find(item=>item.id===active)?.label}</h1>{data.privileged&&(observations.error||observations.stale)&&<span className={s.visuallyHidden} role="status">{observations.error?"Connection interrupted":"Observations delayed"}</span>}<AdminButton icon={ArrowClockwiseIcon} className={s.refreshButton} aria-busy={manualRefresh||pending} disabled={manualRefresh||pending} onClick={()=>{void refresh();}}>{manualRefresh||pending?"Refreshing…":"Refresh data"}</AdminButton></div>:<h1 className={s.visuallyHidden}>{navigation.find(item=>item.id===active)?.label}</h1>}
      <div className={s.content}>{active==="access"?<AdminAccess role={data.role}/>:active==="components"?<AdminComponents data={data} snapshot={operations}/>:active==="overview"?<div className={s.overviewGrid}><AdminOverviewContent tab="overview" data={data} snapshot={operations} connected={connected} navigate={navigate}/></div>:active==="data"?<AdminOverviewContent tab="data" data={data} snapshot={operations} connected={connected} navigate={navigate}/>:<AdminOperations tab={active} snapshot={operations} stale={observations.stale} error={observations.error}/>}</div>
      </>}
    </main>
    {data.privileged&&<button type="button" className={a.componentsDock} aria-label="Open components" aria-current={!future&&active==="components"?"page":undefined} onClick={()=>navigate("components")}><StackIcon size={19} aria-hidden="true"/><span>Components</span></button>}
  </div></AdminAppearanceContext.Provider>;
}
