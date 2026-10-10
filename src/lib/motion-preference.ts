"use client";
import { useSyncExternalStore } from "react";
let sessionPreference: boolean | undefined;
function snapshot() {
  if (sessionPreference !== undefined) return sessionPreference;
  try { const saved=localStorage.getItem("infirals-motion"); if(saved) return saved==="on"; } catch {}
  return !matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function subscribe(callback:()=>void) {
  const media=matchMedia("(prefers-reduced-motion: reduce)");
  const update=()=>{document.documentElement.dataset.motion=routeSnapshot()?"on":"off";callback();};
  document.documentElement.dataset.motion=routeSnapshot()?"on":"off";
  media.addEventListener("change",update);window.addEventListener("infirals:motion",update);window.addEventListener("storage",update);
  return ()=>{media.removeEventListener("change",update);window.removeEventListener("infirals:motion",update);window.removeEventListener("storage",update);};
}
// The homepage brief explicitly enables motion on entry. Do not persist this
// route choice or let a carousel control change the site's motion preference.
function routeSnapshot() {
  return location.pathname === "/" ? (sessionPreference ?? true) : snapshot();
}
export function useMotionPreference() { return useSyncExternalStore(subscribe,routeSnapshot,()=>false); }
export function setMotionPreference(enabled:boolean) {
  sessionPreference=enabled;
  try { localStorage.setItem("infirals-motion",enabled?"on":"off"); } catch {}
  window.dispatchEvent(new Event("infirals:motion"));
}
