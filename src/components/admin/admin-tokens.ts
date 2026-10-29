import type {CSSProperties} from "react";

// The admin's shared visual contract. Components and the catalog use this object.
export const adminTokens={
  colors:{canvas:"#fbf9f6",surface:"#fffefd",ink:"#162033",muted:"#647086",line:"#f2dfba",dockLine:"#e5b578",accent:"#f97316",coral:"#ff6536",rose:"#f43f64",primaryStart:"#b84710",primaryEnd:"#ca2050",success:"#087e60",successSoft:"#eaf9f2",warning:"#9b570a",warningSoft:"#fff5df",danger:"#be2449",dangerSoft:"#fff0f4",info:"#2563b5",infoSoft:"#eef5ff",track:"#fff0ce",terminal:"#182233"},
  radii:{control:12,card:24,pill:999},
  spacing:{small:8,control:12,panel:24,gap:24},
  typography:{title:30,section:19,body:13,label:11,metric:30},
  fonts:{sans:"Plus Jakarta Sans",mono:"JetBrains Mono"},
} as const;

export const adminTheme=Object.fromEntries([
  ...Object.entries(adminTokens.colors).map(([name,value])=>[`--admin-${name.replace(/[A-Z]/g,m=>"-"+m.toLowerCase())}`,value]),
  ...Object.entries(adminTokens.radii).map(([name,value])=>[`--admin-radius-${name}`,`${value}px`]),
  ...Object.entries(adminTokens.spacing).map(([name,value])=>[`--admin-space-${name}`,`${value}px`]),
  ...Object.entries(adminTokens.typography).map(([name,value])=>[`--admin-type-${name}`,`${value}px`]),
]) as CSSProperties;
