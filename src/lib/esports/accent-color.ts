export const esportsAccentPresets = [
  { name: "Blue", color: "#2569B1" },
  { name: "Red", color: "#92100C" },
  { name: "Green", color: "#136C59" },
  { name: "Orange", color: "#AA4F24" },
  { name: "Purple", color: "#4D1C7D" },
] as const;

export type EsportsAccent = `#${string}`;
export const defaultEsportsAccent: EsportsAccent = esportsAccentPresets[0].color;
export const defaultEsportsAccentSnapshot = JSON.stringify(defaultEsportsAccent);
export const esportsAccentCookie = "infirals-esports-accent";
export function parseEsportsAccentCookie(value: unknown): EsportsAccent {
  return typeof value === "string" && /^[0-9a-f]{6}$/i.test(value) ? normalizeEsportsAccent(`#${value}`) : defaultEsportsAccent;
}

export function esportsRocketAsset(value: EsportsAccent): string {
  const color = normalizeEsportsAccent(value);
  const distance = (candidate: string) => [1,3,5].reduce((sum,index) => sum + (parseInt(color.slice(index,index+2),16)-parseInt(candidate.slice(index,index+2),16)) ** 2, 0);
  const preset = esportsAccentPresets.reduce((nearest,item) => distance(item.color) < distance(nearest.color) ? item : nearest);
  return `/assets/esports/rockets/xp-rocket-${preset.name.toLowerCase()}.webp`;
}

export function parseEsportsAccent(value: unknown): EsportsAccent | null {
  if (typeof value !== "string") return null;
  const color = value.trim().toUpperCase();
  if (/^#[0-9A-F]{6}$/.test(color)) return color as EsportsAccent;
  if (/^#[0-9A-F]{3}$/.test(color)) return `#${color.slice(1).split("").map(channel => channel + channel).join("")}`;
  return null;
}

export function normalizeEsportsAccent(value: unknown): EsportsAccent {
  return parseEsportsAccent(value) ?? defaultEsportsAccent;
}

function mix(color: string, target: string, amount: number): string {
  const channel = (index: number) => Math.round(parseInt(color.slice(index, index + 2), 16) * (1 - amount) + parseInt(target.slice(index, index + 2), 16) * amount).toString(16).padStart(2, "0");
  return "#" + channel(1) + channel(3) + channel(5);
}

function luminance(color: string): number {
  return [1,3,5].reduce((sum,index,channel) => {
    const value = parseInt(color.slice(index,index+2),16) / 255;
    return sum + (value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4) * [.2126,.7152,.0722][channel];
  }, 0);
}
function contrast(a: string, b: string): number {
  const first = luminance(a), second = luminance(b);
  return (Math.max(first,second) + .05) / (Math.min(first,second) + .05);
}
function accentText(color: string): string {
  if (contrast(color,"#fff3e5") >= 4.5) return "#fff3e5";
  return contrast(color,"#000000") >= 4.5 ? "#000000" : "#ffffff";
}
function actionShade(color: string, amount: number, text: string): string {
  const shade = mix(color,"#000000",amount);
  return contrast(shade,text) >= 4.5 ? shade : mix(color,"#ffffff",amount);
}
function readableAccent(color: string, dark: boolean): string {
  const start = dark ? mix(color,"#fff3e5",.62) : color;
  const surfaces = dark ? ["#17191c","#22262c","#2b3037"] : ["#fbf4e8","#fff9f0","#eee3d6"];
  for (let step = 0; step <= 20; step++) {
    const ink = mix(start,dark ? "#ffffff" : "#211a1b",step / 20);
    if (surfaces.every(surface => contrast(ink,surface) >= 4.5)) return ink;
  }
  return dark ? "#ffffff" : "#211a1b";
}

export function esportsAccentVariables(value: EsportsAccent): Record<`--${string}`, string> {
  const color = normalizeEsportsAccent(value);
  const text = accentText(color);
  return {
    "--es-accent": color,
    "--es-print-red": color,
    "--es-print-red-deep": actionShade(color, .28, text),
    "--es-print-red-hover": actionShade(color, .16, text),
    "--es-print-text": text,
    "--es-print-red-light": mix(color, "#fbf4e8", .12),
    "--es-accent-soft": mix(color, "#fbf4e8", .9),
  };
}

export type EsportsColorMode = "light" | "dark";
export type EsportsColorModePreference = EsportsColorMode | "system";
export const esportsColorModeKey = "infirals.esports.color-mode.v3";
export const esportsColorModeCookie = "infirals-esports-mode";
export type EsportsInitialColorMode = { preference: EsportsColorModePreference; mode: EsportsColorMode };
export function parseEsportsColorModeCookie(value: unknown): EsportsInitialColorMode {
  const [preference,mode] = typeof value === "string" ? value.split(".") : [];
  const selected = normalizeEsportsColorModePreference(preference);
  return { preference:selected, mode:resolveEsportsColorMode(selected,mode === "dark") };
}
export const normalizeEsportsColorMode = (value: unknown): EsportsColorMode => value === "dark" ? "dark" : "light";
export const normalizeEsportsColorModePreference = (value: unknown): EsportsColorModePreference => value === "light" || value === "dark" ? value : "system";
export const resolveEsportsColorMode = (preference: EsportsColorModePreference, systemDark: boolean): EsportsColorMode => preference === "system" ? systemDark ? "dark" : "light" : preference;

export function esportsThemeVariables(accent: EsportsAccent, mode: EsportsColorMode): Record<`--${string}`, string> {
  const dark = mode === "dark";
  const color = normalizeEsportsAccent(accent);
  return {
    ...esportsAccentVariables(color),
    "--es-bg": dark ? "#141414" : "#fbf4e8",
    "--es-surface": dark ? "#141414" : "#eee3d6",
    "--es-surface-raised": dark ? "#141414" : "#fff9f0",
    "--es-chrome": dark ? "#141414" : "#eaddc9",
    "--es-topbar": dark ? "#141414" : "#f0e5d5",
    "--es-ink": dark ? "#f2ede5" : "#211a1b",
    "--es-muted": dark ? "#bcb4a8" : "#66564d",
    "--es-line": dark ? "#3d4148" : "#cfbda9",
    "--es-soft-line": dark ? "#827b71" : "#95816b",
    "--es-inverse": dark ? "#141414" : "#fff7ed",
    "--es-selected": dark ? "#f2ede5" : "#211a1b",
    "--es-accent-ink": readableAccent(color, dark),
    "--es-accent-soft": mix(color, dark ? "#22262c" : "#fbf4e8", dark ? .8 : .9),
    "--es-gradient-opacity": dark ? ".24" : ".18",
    "--es-color-scheme": mode,
  };
}
