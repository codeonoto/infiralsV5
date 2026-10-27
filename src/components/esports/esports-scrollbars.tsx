import { esportsThemeVariables, type EsportsAccent, type EsportsColorMode } from "@/lib/esports/accent-color";

export function EsportsScrollbarTheme({accent,colorMode}:{accent:EsportsAccent;colorMode:EsportsColorMode}) {
  const theme=esportsThemeVariables(accent,colorMode);
  return <style>{`:root:has([data-esports-scroll-theme]){--es-scroll-accent:${theme["--es-accent-ink"]};--es-scroll-ink:${theme["--es-accent-ink"]};--es-scroll-track:${theme["--es-bg"]};--es-scroll-line:${theme["--es-soft-line"]};}`}</style>;
}
