import { cookies } from "next/headers";
import { EsportsInitialTheme } from "@/components/esports/esports-initial-theme";
import { PrizeCurrencyProvider } from "@/components/esports/prize-currency";
import { EsportsInitialSession } from "@/components/esports/esports-initial-session";
import { esportsInitialSession } from "@/lib/esports/initial-session";
import { esportsAccentCookie, esportsColorModeCookie, parseEsportsAccentCookie, parseEsportsColorModeCookie } from "@/lib/esports/accent-color";

export default async function EsportsLayout({ children }: { children: React.ReactNode }) {
  const [saved,session] = await Promise.all([cookies(),esportsInitialSession()]);
  const initial = { ...parseEsportsColorModeCookie(saved.get(esportsColorModeCookie)?.value), accent:parseEsportsAccentCookie(saved.get(esportsAccentCookie)?.value), sidebarCollapsed:saved.get("infirals-esports-sidebar")?.value==="collapsed" };
  return <EsportsInitialSession initial={session}><EsportsInitialTheme initial={initial}><PrizeCurrencyProvider>{children}</PrizeCurrencyProvider></EsportsInitialTheme></EsportsInitialSession>;
}
