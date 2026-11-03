"use client";
import { useSiteTheme } from "@/components/site-theme";
/** Public Esports controls update the shared website preference. */
export function useEsportsColorMode() {
  const { mode, preference, setPreference } = useSiteTheme();
  return { colorMode: mode, colorModePreference: preference, setColorMode: setPreference };
}
