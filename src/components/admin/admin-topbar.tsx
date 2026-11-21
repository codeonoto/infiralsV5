"use client";

import Link from "next/link";
import {useMemo,type ReactNode,type CSSProperties} from "react";
import {Switch} from "radix-ui";
import {SunIcon,MoonIcon} from "@phosphor-icons/react";
import {ProfileUtilities} from "@/components/account/profile-design/profile-toolbar";
import {ProfileMenu} from "@/components/accounts/profile-menu";
import {useNavbarAccount} from "@/components/accounts/use-navbar-account";
import type {AdminOverview} from "@/lib/admin/overview";
import {AdminClock} from "./admin-clock";
import {MobileSectionMenu,WorkspaceSwitcher,type SectionOption} from "./workspace-switcher";
import s from "./admin-cream.module.css";
import a from "./admin-appearance.module.css";

export function AdminTopbar({data,brand,article=false,mode,theme,section,sections,onSectionChange,onModeChange,children}:{
  data:AdminOverview;brand:ReactNode;article?:boolean;mode:"light"|"dark";theme:CSSProperties;
  section:string;sections:SectionOption[];onSectionChange:(id:string)=>void;onModeChange:(dark:boolean)=>void;children:ReactNode;
}){
  const initial=useMemo(()=>({displayName:data.account.name,avatar:data.account.avatar??"",level:data.account.level,xpFill:data.account.xpFill}),[data.account]);
  const account=useNavbarAccount(initial);
  const panelStyle={colorScheme:mode,"--profile-glass-background":mode==="dark"?"#202020":"#fff","--profile-text-color":mode==="dark"?"#f2f2f2":"#292929","--profile-glass-border":mode==="dark"?"#414141":"#dedede","--menu-base-background":mode==="dark"?"#202020":"#fff"} as CSSProperties;
  return <header className={`${s.topbar} ${a.topbar}`}>
    <Link href={article?"/admin/articles":"/admin"} className={`${s.brand} ${s.mobileBrand}`} aria-label={article?"INFIRALS Article Room":"INFIRALS Admin home"}>{brand}</Link>
    <div className={`${s.workspaces} ${a.workspaceControls}`}>
      <WorkspaceSwitcher role={data.role} current={article?"/admin/articles":"/admin"} mode={mode} theme={theme}/>
      <MobileSectionMenu current={section} sections={sections} onSelect={onSectionChange} mode={mode} theme={theme}/>
    </div>
    <div className={a.searchSlot}>{children}</div>
    <div className={`${s.topbarActions} ${a.actions}`} aria-label="Account controls"><AdminClock initial={data.checkedAt}/><span className={a.divider} aria-hidden="true"/><Switch.Root className={a.modeSwitch} checked={mode==="dark"} onCheckedChange={onModeChange} aria-label="Dark mode"><SunIcon className={a.sun} size={15} aria-hidden="true"/><MoonIcon className={a.moon} size={15} aria-hidden="true"/><Switch.Thumb className={a.thumb}>{mode==="dark"?<MoonIcon size={15} weight="fill" aria-hidden="true"/>:<SunIcon size={15} weight="fill" aria-hidden="true"/>}</Switch.Thumb></Switch.Root><span className={a.divider} aria-hidden="true"/><ProfileUtilities className={s.accountUtilities} navbar appearance="admin" panelStyle={panelStyle}/><ProfileMenu navbar appearance="admin" panelStyle={panelStyle} {...(account??initial)}/></div>
  </header>;
}
