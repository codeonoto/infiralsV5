"use client";

import { useContext, useEffect, useState } from "react";
import { ArrowSquareOutIcon, BroadcastIcon } from "@phosphor-icons/react";
import type { GameId } from "@/lib/esports/types";
import { useNavbarAccount, useNavbarAccountGeneration } from "@/components/accounts/use-navbar-account";
import { EsportsSessionContext } from "./esports-initial-session";
import { EsportsUtilityLink } from "./esports-utility-link";

export function EsportsStudioLink({eventId,game,className}: {eventId?:string;game?:GameId;className?:string} = {}) {
  const initial = useContext(EsportsSessionContext);
  const account = useNavbarAccount(initial.account);
  const generation=useNavbarAccountGeneration();
  const [access, setAccess] = useState(()=>({generation:0,eventId:undefined as string | undefined,allowed:initial.studioAllowed}));
  useEffect(() => {
    if (!account) return;
    let controller: AbortController | undefined;
    const check = async () => {
      controller?.abort();
      const request = new AbortController();
      controller = request;
      try {
        const params=new URLSearchParams({access:"1",...(eventId && game ? {event:eventId,game} : {})});
        const response = await fetch("/api/admin/esports?"+params, {
          cache: "no-store",
          signal: AbortSignal.any([request.signal, AbortSignal.timeout(10000)]),
        });
        const body = response.ok ? await response.json() : null;
        if (!request.signal.aborted) setAccess({ generation,eventId,allowed:body?.allowed === true });
      } catch {
        if (!request.signal.aborted) setAccess({ generation,eventId,allowed:false });
      }
    };
    void check();
    const refresh = () => { if (document.visibilityState === "visible") void check(); };
    window.addEventListener("focus", refresh);
    const timer = window.setInterval(refresh, 60000);
    return () => { controller?.abort(); window.removeEventListener("focus", refresh); window.clearInterval(timer); };
  }, [account,generation,eventId,game]);
  if (!account || access.generation !== generation || access.eventId !== eventId || !access.allowed) return null;
  if (eventId && game) return <a href={"/admin/esports?"+new URLSearchParams({event:eventId,game})} className={className}
    target="_blank" rel="noopener" aria-label="Edit event in Esports Studio" title="Edit event in Esports Studio">
    <ArrowSquareOutIcon size={16} aria-hidden="true"/><span>Edit event</span>
  </a>;
  return <EsportsUtilityLink href="/admin/esports" label="Esports Studio"><BroadcastIcon size={18} aria-hidden="true" /></EsportsUtilityLink>;
}
