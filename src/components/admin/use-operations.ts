"use client";

import {useCallback,useEffect,useRef,useState} from "react";
import type {OperationsSnapshot} from "@/lib/admin/operations";

export function useOperations(initial:OperationsSnapshot|null,enabled:boolean,renderedAt:string){
  const [snapshot,setSnapshot]=useState(initial),[error,setError]=useState(false),[busy,setBusy]=useState(false),[now,setNow]=useState(()=>Date.parse(renderedAt));
  const request=useRef<AbortController|null>(null);
  const refresh=useCallback(async()=>{
    if(!enabled||request.current||document.hidden)return;
    const controller=new AbortController();request.current=controller;setBusy(true);
    const timeout=setTimeout(()=>controller.abort(),12000);
    try{
      const response=await fetch("/api/admin/operations",{cache:"no-store",signal:controller.signal});
      if(!response.ok)throw Error("Unavailable");
      const value=await response.json();if(!value.snapshot?.checkedAt)throw Error("Unavailable");
      if(request.current===controller){setSnapshot(value.snapshot);setError(false);}
    }catch{if(request.current===controller)setError(true);}
    finally{clearTimeout(timeout);if(request.current===controller){request.current=null;setBusy(false);setNow(Date.now());}}
  },[enabled]);
  useEffect(()=>{
    if(!enabled)return;
    const timer=setInterval(()=>{setNow(Date.now());void refresh();},15000);
    const visible=()=>{if(!document.hidden)void refresh();};document.addEventListener("visibilitychange",visible);
    return()=>{
      clearInterval(timer);
      document.removeEventListener("visibilitychange",visible);
      const current=request.current;
      request.current=null;
      current?.abort();
    };
  },[enabled,refresh]);
  const stale=!!snapshot&&now-Date.parse(snapshot.checkedAt)>90000;
  return {snapshot,error,busy,stale,refresh};
}
