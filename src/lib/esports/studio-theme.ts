import { esportsThemeVariables } from "./accent-color";

// Studio renders the same palette on the server and client, independently of
// public esports cookies, localStorage and the operating-system color scheme.
export const studioAccent="#000000" as const;
export const studioColorMode="dark" as const;
export const studioThemeVariables=esportsThemeVariables(studioAccent,studioColorMode);
