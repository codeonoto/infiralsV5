"use client";

import { createContext, type ReactNode } from "react";
import { defaultEsportsAccent, type EsportsAccent, type EsportsInitialColorMode } from "@/lib/esports/accent-color";

type InitialTheme = EsportsInitialColorMode & { accent: EsportsAccent; sidebarCollapsed?: boolean };
export const EsportsInitialThemeContext = createContext<InitialTheme>({ preference:"system", mode:"light", accent:defaultEsportsAccent });

export function EsportsInitialTheme({ initial, children }: { initial: InitialTheme; children: ReactNode }) {
  return <EsportsInitialThemeContext value={initial}>{children}</EsportsInitialThemeContext>;
}
