"use client";

import { navigateWithTransition } from "@/components/route-transition";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useLayoutEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import baseline from "@/components/ui/page-design.module.css";
import { esportsGames, type EsportsView, type GameId, type PreviewData } from "@/lib/esports/types";
import { esportsRoute, gameFromEsportsPath, gameSelectionHref, isComponentsSection, legacyEsportsHref, pageViewSelectionHref } from "@/lib/esports/section-navigation";
import { esportsThemeVariables } from "@/lib/esports/accent-color";
import { esportsDefault, esportsDefaultDisplay } from "./hub-fonts";
import { EsportsMobileDrawer, EsportsSectionBar, EsportsSidebar } from "./esports-sidebar";
import { useEsportsAccent } from "./use-esports-accent";
import { useEsportsColorMode } from "./use-esports-color-mode";
import { EsportsAccentBackground } from "./esports-accent-background";
import { EsportsInitialThemeContext } from "./esports-initial-theme";
import { EsportsScrollbarTheme } from "./esports-scrollbars";
import "./esports-scrollbars.css";
import styles from "./workspace.module.css";
import dark from "./workspace-dark.module.css";
import clean from "./workspace-default.module.css";

export const EsportsWorkspaceShellContext = createContext<GameId | null>(null);
const gamePreferenceKey = "infirals.esports.game";
const sidebarPreferenceKey = "infirals.esports.sidebar";
function persistSidebar(collapsed:boolean) {
  try { document.cookie=`infirals-esports-sidebar=${collapsed?"collapsed":"expanded"}; Path=/esports; Max-Age=31536000; SameSite=Lax`; } catch { /* Optional preference. */ }
}
function readSidebarCollapsed(): boolean {
  try { const saved=localStorage.getItem(sidebarPreferenceKey); if(saved)return saved==="collapsed"; } catch { /* Optional storage. */ }
  try {
    const saved=document.cookie.split("; ").find(part=>part.startsWith("infirals-esports-sidebar="))?.split("=")[1];
    if(saved==="collapsed"||saved==="expanded")return saved==="collapsed";
  } catch { /* Use the responsive default. */ }
  return window.matchMedia("(max-width: 900px)").matches;
}
function subscribeSidebar(callback:()=>void) {
  const compact=window.matchMedia("(max-width: 900px)");
  compact.addEventListener("change",callback);
  window.addEventListener("infirals:esports-sidebar",callback);
  window.addEventListener("storage",callback);
  return ()=>{compact.removeEventListener("change",callback);window.removeEventListener("infirals:esports-sidebar",callback);window.removeEventListener("storage",callback);};
}

/** Owned by the game layout so section navigation never replaces the chrome. */
export function EsportsWorkspaceShell({children,data,initialGame="bgmi",fallbackView="live"}:{children:ReactNode;data:PreviewData;initialGame?:GameId;fallbackView?:EsportsView}) {
  const initialTheme=useContext(EsportsInitialThemeContext);
  const {accent,setAccent}=useEsportsAccent();
  const {colorMode,colorModePreference,setColorMode}=useEsportsColorMode();
  const pathname=usePathname(),router=useRouter();
  const game=gameFromEsportsPath(pathname)??initialGame;
  const route=esportsRoute(pathname.split("/").slice(3));
  const view=route?.view??fallbackView;
  const detail=Boolean(route?.eventSlug);
  const upcoming=detail&&data.scheduledEvents?.some(event=>event.id===route?.eventSlug&&event.game===game&&event.status==="Upcoming");
  const activeView=upcoming?null:detail?(route?.ongoing?"ongoing":"past"):view;
  useEffect(()=>{
    if(isComponentsSection(window.location.href)){router.replace(pageViewSelectionHref(window.location.href,"data"),{scroll:false});return;}
    const routeGame=gameFromEsportsPath(pathname);
    if(routeGame){try{localStorage.setItem(gamePreferenceKey,routeGame);}catch{/* Optional preference. */}}
    else if(pathname==="/esports"){
      let saved:string|null=null;
      try{saved=localStorage.getItem(gamePreferenceKey);}catch{/* Optional preference. */}
      const preferred=esportsGames.find(item=>item.id===saved)?.id??initialGame;
      router.replace(legacyEsportsHref(pathname,{...Object.fromEntries(new URLSearchParams(window.location.search)),canvas:"data"},preferred),{scroll:false});
    }
  },[pathname,router,initialGame]);
  const sidebarCollapsed=useSyncExternalStore(subscribeSidebar,readSidebarCollapsed,()=>initialTheme.sidebarCollapsed??false);
  useLayoutEffect(()=>{
    try{if(localStorage.getItem(sidebarPreferenceKey)&&sidebarCollapsed===readSidebarCollapsed())persistSidebar(sidebarCollapsed);}catch{/* Optional preference. */}
  },[sidebarCollapsed]);
  const [sidebarOverride,setSidebarOverride]=useState<boolean|null>(null);
  const collapsed=sidebarOverride??sidebarCollapsed;
  function toggleSidebar(){
    const next=!collapsed;
    persistSidebar(next);
    try{localStorage.setItem(sidebarPreferenceKey,next?"collapsed":"expanded");setSidebarOverride(null);}catch{setSidebarOverride(next);}
    window.dispatchEvent(new Event("infirals:esports-sidebar"));
  }
  function selectGame(id:GameId){
    try{localStorage.setItem(gamePreferenceKey,id);}catch{/* Optional preference. */}
    if(id===game)return;
    navigateWithTransition(gameSelectionHref(window.location.href,id));
  }
  return <EsportsWorkspaceShellContext value={game}><div className={`${baseline.page} ${styles.workspace} ${dark.page} ${clean.page} ${esportsDefault.variable} ${esportsDefaultDisplay.variable}`} style={esportsThemeVariables(accent,colorMode)} data-nav-tone="dark" data-view={view} data-content-mode="data" data-ui-theme="default" data-esports-scroll-theme="" data-color-mode={colorMode} data-sidebar-collapsed={collapsed} data-event-detail={detail}>
    <EsportsScrollbarTheme accent={accent} colorMode={colorMode}/>
    <div className={`${styles.content} ${dark.layout}`}>
      <EsportsAccentBackground/>
      <EsportsSidebar game={game} onWarmGame={id=>router.prefetch(gameSelectionHref(window.location.href,id))} onSelectGame={selectGame} collapsed={collapsed} onToggle={toggleSidebar} activeView={activeView} accent={accent} onAccentChange={setAccent} colorMode={colorMode} colorModePreference={colorModePreference} onColorModeChange={setColorMode}/>
      {!collapsed&&<button className={clean.sidebarBackdrop} aria-label="Close esports sidebar" onClick={toggleSidebar}/>}
      <EsportsSectionBar game={game} view={activeView} data={data} accent={accent} colorMode={colorMode} mobileMenu={<EsportsMobileDrawer key={pathname} game={game} onWarmGame={id=>router.prefetch(gameSelectionHref(window.location.href,id))} onSelectGame={selectGame} activeView={activeView} data={data} contentMode="data" accent={accent} onAccentChange={setAccent} colorMode={colorMode} colorModePreference={colorModePreference} onColorModeChange={setColorMode}/>}/>
      <main id="main" className={dark.mainPanel} tabIndex={-1}>{children}</main>
    </div>
  </div></EsportsWorkspaceShellContext>;
}
