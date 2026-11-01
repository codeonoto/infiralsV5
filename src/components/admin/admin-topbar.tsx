"use client";

import Link from "next/link";
import {useMemo,type ReactNode,type CSSProperties} from "react";
import {Switch} from "radix-ui";
import {ArrowUpRightIcon,SunIcon,MoonIcon} from "@phosphor-icons/react";
import {ProfileUtilities} from "@/components/account/profile-design/profile-toolbar";
import {ProfileMenu} from "@/components/accounts/profile-menu";
import {useNavbarAccount} from "@/components/accounts/use-navbar-account";
import {canOpenEsports,canEditArticles,canOpenDashboard} from "@/lib/esports/studio-permissions.mjs";
import type {AdminOverview} from "@/lib/admin/overview";
import {AdminClock} from "./admin-clock";
import s from "./admin-cream.module.css";
import a from "./admin-appearance.module.css";

export function AdminTopbar({data,brand,article=false,mode,onModeChange,children}:{data:AdminOverview;brand:ReactNode;article?:boolean;mode:"light"|"dark";onModeChange:(dark:boolean)=>void;children:ReactNode}){
  const initial=useMemo(()=>({displayName:data.account.name,avatar:data.account.avatar??"",level:data.account.level,xpFill:data.account.xpFill}),[data.account]);
  const account=useNavbarAccount(initial);
  const panelStyle={colorScheme:mode,"--profile-glass-background":mode==="dark"?"#202020":"#fff","--profile-text-color":mode==="dark"?"#f2f2f2":"#292929","--profile-glass-border":mode==="dark"?"#414141":"#dedede","--menu-base-background":mode==="dark"?"#202020":"#fff"} as CSSProperties;
  return <header className={`${s.topbar} ${a.topbar}`}>
    <Link href={article?"/admin/articles":"/admin"} className={`${s.brand} ${s.mobileBrand}`} aria-label={article?"INFIRALS Article Room":"INFIRALS Admin home"}>{brand}</Link>
    <nav className={`${s.workspaces} ${article?a.articleWorkspaces:""}`} aria-label="Workspaces">{canOpenDashboard(data.role)&&<Link href="/admin" aria-current={!article?"page":undefined}>Dashboard</Link>}{canEditArticles(data.role)&&<Link href="/admin/articles" aria-current={article?"page":undefined}>Article Room<ArrowUpRightIcon size={12} aria-hidden="true"/></Link>}{canOpenEsports(data.role)&&<Link href="/admin/esports">Esport Studio<ArrowUpRightIcon size={12} aria-hidden="true"/></Link>}</nav>
    <div className={a.searchSlot}>{children}</div>
    <div className={`${s.topbarActions} ${a.actions}`} aria-label="Account controls"><AdminClock initial={data.checkedAt}/><span className={a.divider} aria-hidden="true"/><Switch.Root className={a.modeSwitch} checked={mode==="dark"} onCheckedChange={onModeChange} aria-label="Dark mode"><SunIcon className={a.sun} size={15} aria-hidden="true"/><MoonIcon className={a.moon} size={15} aria-hidden="true"/><Switch.Thumb className={a.thumb}>{mode==="dark"?<MoonIcon size={15} weight="fill" aria-hidden="true"/>:<SunIcon size={15} weight="fill" aria-hidden="true"/>}</Switch.Thumb></Switch.Root><span className={a.divider} aria-hidden="true"/><ProfileUtilities className={s.accountUtilities} navbar appearance="admin" panelStyle={panelStyle}/><ProfileMenu navbar appearance="admin" panelStyle={panelStyle} {...(account??initial)}/></div>
  </header>;
}
