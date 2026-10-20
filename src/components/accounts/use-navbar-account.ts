"use client";

import {profileUpdatedEvent} from "./profile-updated";
import {useEffect,useSyncExternalStore} from "react";
import {accountsEnabled} from "@/lib/accounts";
import {createClient} from "@/lib/supabase/client";
import {createNavbarAccountStore} from "./navbar-account-store.mjs";

type NavbarAccount={displayName:string;avatar:string;level:number;xpFill:number};
const store=createNavbarAccountStore(async():Promise<NavbarAccount|null>=>{
  const response=await fetch("/account/navigation",{cache:"no-store",signal:AbortSignal.timeout(10000)});
  const body=await response.json();
  if(response.status===401||response.status===404||(response.ok&&!body.signedIn))return null;
  if(!response.ok)throw new Error("Account temporarily unavailable");
  return {displayName:body.displayName,avatar:body.avatar,level:body.level??0,xpFill:body.xpFill??0};
});
let authUserId:string|null|undefined;
const serverSnapshot=()=>undefined;
export function useNavbarAccount(){
  const account=useSyncExternalStore(store.subscribe,store.getSnapshot,serverSnapshot) as NavbarAccount|null|undefined;
  useEffect(()=>{
    if(!accountsEnabled())return;
    const refresh=(force=false)=>{void store.refresh(force).catch(()=>{});};
    refresh();
    const {data:{subscription}}=createClient().auth.onAuthStateChange((event,session)=>{
      const id=session?.user.id??null;
      if(event==="SIGNED_OUT"){authUserId=null;store.clear(null);return;}
      if(authUserId!==undefined&&authUserId!==id)store.clear(undefined);
      authUserId=id;
      refresh(event!=="INITIAL_SESSION");
    });
    const focus=()=>refresh();
    const updated=()=>refresh(true);
    window.addEventListener("focus",focus);
    window.addEventListener(profileUpdatedEvent,updated);
    const channel=typeof BroadcastChannel!=="undefined"?new BroadcastChannel(profileUpdatedEvent):null;
    if(channel)channel.onmessage=updated;
    return()=>{subscription.unsubscribe();window.removeEventListener("focus",focus);window.removeEventListener(profileUpdatedEvent,updated);channel?.close();};
  },[]);
  return accountsEnabled()?account:null;
}
