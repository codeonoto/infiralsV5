import "server-only";
import {canOpenEsports} from "./studio-permissions.mjs";
import { cache } from "react";
import { headers } from "next/headers";
import { accountNavigation } from "@/lib/accounts/navigation-server";
import { studioActor, studioRepository } from "./studio-server";
import type { NavbarAccount } from "@/components/accounts/use-navbar-account";
import type { EsportsSession } from "@/components/esports/esports-initial-session";

// Request-local, verified navbar projection only. Never serialize a profile DTO,
// session token, Studio document or member list into the public workspace.
export const esportsInitialAccount = cache(async (): Promise<NavbarAccount | null | undefined> => {
  try {
    const incoming = await headers();
    const response = await accountNavigation(new Request("http://internal.invalid/account/navigation", {
      headers: { cookie: incoming.get("cookie") ?? "", "user-agent": incoming.get("user-agent") ?? "" },
    }));
    const body = await response.json();
    if (response.status === 401 || response.status === 404 || (response.ok && !body.signedIn)) return null;
    if (!response.ok) return undefined;
    return { displayName: body.displayName, avatar: body.avatar, level: body.level ?? 0, xpFill: body.xpFill ?? 0 };
  } catch { return undefined; }
});

export const esportsInitialSession = cache(async (): Promise<EsportsSession> => {
  const account = await esportsInitialAccount();
  let studioAllowed = false;
  if (account && (process.env.NODE_ENV === "development"||process.env.ESPORTS_STUDIO_ENABLED==="true")) {
    try {
      const repo = studioRepository(), actor = await studioActor();
      if (repo && actor) {
        const { role } = await repo.versions(actor);
        studioAllowed = canOpenEsports(role);
      }
    } catch { /* A failed permission check must not reveal the Studio link. */ }
  }
  return { account, studioAllowed };
});
