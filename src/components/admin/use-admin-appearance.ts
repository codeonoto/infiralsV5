"use client";



import {createContext,type CSSProperties} from "react";
import {useSiteTheme} from "@/components/site-theme";
import {adminTheme} from "./admin-tokens";
export const AdminAppearanceContext=createContext<{style:CSSProperties;mode:"light"|"dark"}>({style:adminTheme,mode:"light"});
export function useAdminAppearance(article=false){
  const {mode,setPreference}=useSiteTheme();
  function changeMode(dark:boolean){setPreference(dark?"dark":"light");}
  const dark=mode==="dark";

  const accent=dark?"#005740":"#17a17c";

  const style={...adminTheme,...(dark?{

    "--admin-hover-bg":"#ffffff06","--admin-canvas":"#141414","--admin-surface":"#141414","--admin-elevated":"#141414","--admin-input":"#141414","--admin-ink":"#f5f5f5","--admin-muted":"#a6a6a6","--admin-line":"#2a2a2a","--admin-dock-line":"#454545","--admin-radius-card":"16px","--admin-radius-control":"10px",

    "--admin-success":"#75d5ae","--admin-success-soft":"#1c3029","--admin-warning":"#e9bd75","--admin-warning-soft":"#332b1f","--admin-danger":"#f69bad","--admin-danger-soft":"#35232b","--admin-info":"#9cbcf4","--admin-info-soft":"#222c3d","--admin-track":"#292929",

  }:{}),...(article?{

    "--admin-accent":accent,"--admin-coral":accent,"--admin-rose":accent,"--admin-line":dark?"#2a2a2a":"#c4e4db","--admin-dock-line":dark?"#454545":"#96cfc0","--admin-track":dark?"#203b33":"#dbf1eb","--admin-primary-start":accent,"--admin-primary-end":accent,"--admin-primary-foreground":dark?"#ffffff":"#082c23",

  }:{}),...(dark?{"--admin-accent":"#e5e5e5","--admin-coral":"#d4d4d4","--admin-rose":"#e5e5e5","--admin-primary-start":"#fafafa","--admin-primary-end":"#d4d4d4","--admin-primary-foreground":"#171717","--admin-track":"#262626"}:{}),"--admin-chart-start":article?"#17a17c":"#f97316","--admin-chart-end":article?"#7ce1b8":"#fbbf72","--admin-accent-soft":`color-mix(in srgb, var(--admin-accent) ${dark?"15":"9"}%, var(--admin-surface))`,"--admin-accent-ink":dark?"color-mix(in srgb, var(--admin-accent) 45%, white)":"var(--admin-primary-start)"} as CSSProperties;

  return {mode,style,changeMode};

}
