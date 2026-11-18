"use client";

import { usePathname } from "next/navigation";
import { createContext, type ReactNode } from "react";
import baseline from "@/components/ui/page-design.module.css";
import type { EsportsView, GameId, PreviewData } from "@/lib/esports/types";
import { esportsRoute, gameFromEsportsPath } from "@/lib/esports/section-navigation";
import { esportsThemeVariables } from "@/lib/esports/accent-color";
import { esportsDefault, esportsDefaultDisplay } from "./hub-fonts";
import { EsportsSectionBar } from "./esports-sidebar";
import { useEsportsAccent } from "./use-esports-accent";
import { useEsportsColorMode } from "./use-esports-color-mode";
import { EsportsAccentBackground } from "./esports-accent-background";
import { EsportsScrollbarTheme } from "./esports-scrollbars";
import "./esports-scrollbars.css";
import styles from "./workspace.module.css";
import dark from "./workspace-dark.module.css";
import clean from "./workspace-default.module.css";

export const EsportsWorkspaceShellContext = createContext<GameId | null>(null);

/** Shared by the hub, game pages and event pages through the workspace layout. */
export function EsportsWorkspaceShell({ children, data, initialGame = "bgmi", fallbackView = "live", ongoingCompetitionPaths = [] }: {
  children: ReactNode; data: PreviewData; initialGame?: GameId; fallbackView?: EsportsView;
  ongoingCompetitionPaths?: readonly string[];
}) {
  const { accent, setAccent } = useEsportsAccent();
  const { colorMode, setColorMode } = useEsportsColorMode();
  const pathname = usePathname();
  const selectedGame = gameFromEsportsPath(pathname);
  const game = selectedGame ?? initialGame;
  const route = esportsRoute(pathname.split("/").slice(3));
  const view = route?.view ?? fallbackView;
  const detail = Boolean(route?.eventSlug);
  const ongoingEvent = route?.ongoing || ongoingCompetitionPaths.includes(pathname);
  const theme = esportsThemeVariables(accent, colorMode);

  return <EsportsWorkspaceShellContext value={game}>
    <div className={`${baseline.page} ${styles.workspace} ${dark.page} ${clean.page} ${esportsDefault.variable} ${esportsDefaultDisplay.variable}`}
      style={theme} data-nav-tone="dark" data-view={view}
      data-content-mode="data" data-ui-theme="default" data-esports-top-navigation="" data-esports-scroll-theme=""
      data-color-mode={colorMode} data-event-detail={detail}>
      <EsportsScrollbarTheme accent={accent} colorMode={colorMode} />
      {pathname === "/esports" && <style>{`
        #site-footer[data-esports-footer] {
          --es-bg:${theme["--es-bg"]};
          --es-ink:${theme["--es-ink"]};
          --es-muted:${theme["--es-muted"]};
          --es-soft-line:${theme["--es-soft-line"]};
          --es-accent-ink:${theme["--es-accent-ink"]};
          --es-accent-soft:${theme["--es-accent-soft"]};
          --font-esports-default:${esportsDefault.style.fontFamily};
        }
      `}</style>}
      <div className={`${styles.content} ${dark.layout}`}>
        <EsportsAccentBackground />
        <EsportsSectionBar pathname={pathname} game={game} selectedGame={selectedGame} view={selectedGame ? view : null} data={data} ongoingEvent={ongoingEvent}
          accent={accent} onAccentChange={setAccent} colorMode={colorMode} onColorModeChange={setColorMode} />
        <main id="main" className={dark.mainPanel} tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  </EsportsWorkspaceShellContext>;
}
