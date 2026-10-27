"use client";

import Link from "next/link";
import { useContext, useEffect, useState } from "react";
import { BroadcastIcon } from "@phosphor-icons/react";
import { useNavbarAccount, useNavbarAccountGeneration } from "@/components/accounts/use-navbar-account";
import { EsportsSessionContext } from "./esports-initial-session";

export function EsportsStudioLink({ iconClassName }: { iconClassName?: string }) {
  const initial = useContext(EsportsSessionContext);
  const account = useNavbarAccount(initial.account);
  const generation=useNavbarAccountGeneration();
  const [access, setAccess] = useState(()=>({generation:0,allowed:initial.studioAllowed}));
  useEffect(() => {
    if (!account) return;
    let controller: AbortController | undefined;
    const check = async () => {
      controller?.abort();
      const request = new AbortController();
      controller = request;
      try {
        const response = await fetch("/api/admin/esports?access=1", {
          cache: "no-store",
          signal: AbortSignal.any([request.signal, AbortSignal.timeout(10000)]),
        });
        const body = response.ok ? await response.json() : null;
        if (!request.signal.aborted) setAccess({ generation, allowed: body?.allowed === true });
      } catch {
        if (!request.signal.aborted) setAccess({ generation, allowed: false });
      }
    };
    void check();
    const refresh = () => { if (document.visibilityState === "visible") void check(); };
    window.addEventListener("focus", refresh);
    const timer = window.setInterval(refresh, 60000);
    return () => { controller?.abort(); window.removeEventListener("focus", refresh); window.clearInterval(timer); };
  }, [account,generation]);
  if (!account || access.generation !== generation || !access.allowed) return null;
  return <Link href="/admin/esports" aria-label="Esports Studio Room"><span className={iconClassName}><BroadcastIcon size={18} aria-hidden="true" /></span><span>Studio Room</span></Link>;
}
