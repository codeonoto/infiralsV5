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
  const update=()=>{document.documentElement.dataset.motion=snapshot()?"on":"off";callback();};
  document.documentElement.dataset.motion=snapshot()?"on":"off";
  media.addEventListener("change",update);window.addEventListener("infirals:motion",update);window.addEventListener("storage",update);
  return ()=>{media.removeEventListener("change",update);window.removeEventListener("infirals:motion",update);window.removeEventListener("storage",update);};
}
export function useMotionPreference() { return useSyncExternalStore(subscribe,snapshot,()=>false); }
export function setMotionPreference(enabled:boolean) {
  sessionPreference=enabled;
  try { localStorage.setItem("infirals-motion",enabled?"on":"off"); } catch {}
  window.dispatchEvent(new Event("infirals:motion"));
}
