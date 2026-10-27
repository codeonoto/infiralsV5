"use client";

import { createContext, type ReactNode } from "react";
import type { NavbarAccount } from "@/components/accounts/use-navbar-account";

export type EsportsSession = { account: NavbarAccount | null | undefined; studioAllowed: boolean };
export const EsportsSessionContext = createContext<EsportsSession>({ account: undefined, studioAllowed: false });
export function EsportsInitialSession({ initial, children }: { initial: EsportsSession; children: ReactNode }) {
  return <EsportsSessionContext value={initial}>{children}</EsportsSessionContext>;
}
