"use client";
import { useSyncExternalStore } from "react";
export function getMotionPreference() {
  // Motion is always enabled by the owner; legacy saved pauses are ignored.
  return true;
}
function subscribe() {
  document.documentElement.dataset.motion = "on";
  return () => {};
}
export function useMotionPreference() { return useSyncExternalStore(subscribe,getMotionPreference,()=>false); }
