"use client";

import {profileUpdatedEvent} from "./profile-updated";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { accountsEnabled } from "@/lib/accounts";
import { createClient } from "@/lib/supabase/client";

export function useNavbarAccount() {
  const pathname = usePathname();
  const [account, setAccount] = useState<{ displayName: string; avatar: string; level:number; xpFill:number } | null | undefined>(undefined);
  useEffect(() => {
    if (!accountsEnabled()) return;
    let generation = 0;
    let disposed = false;
    let controller: AbortController | null = null;
    const refresh = async () => {
      const current = ++generation;
      controller?.abort(); controller = new AbortController();
      try {
        const response = await fetch("/account/navigation", { cache: "no-store", signal: controller.signal });
        const body = await response.json();
        if (!disposed && current === generation) {
          if (response.ok && body.signedIn) setAccount({ displayName: body.displayName, avatar: body.avatar, level:body.level??0, xpFill:body.xpFill??0 });
          else if (response.ok || response.status === 401 || response.status === 404) setAccount(null);
        }
      } catch { /* A transient connection failure does not imply sign-out. */ }
    };
    void refresh();
    const { data: { subscription } } = createClient().auth.onAuthStateChange(event => {
      if (event === "SIGNED_OUT") { ++generation; controller?.abort(); setAccount(null); }
      else void refresh();
    });
    const focus = () => { void refresh(); };
    window.addEventListener("focus", focus);
    window.addEventListener(profileUpdatedEvent,focus);
    const channel=typeof BroadcastChannel!=="undefined"?new BroadcastChannel(profileUpdatedEvent):null;
    if(channel)channel.onmessage=focus;
    return () => { disposed = true; controller?.abort(); subscription.unsubscribe(); window.removeEventListener("focus", focus);window.removeEventListener(profileUpdatedEvent,focus);channel?.close(); };
  }, [pathname]);
  return accountsEnabled() ? account : null;
}
