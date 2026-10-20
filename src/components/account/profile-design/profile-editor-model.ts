import importedCharacters from "@/content/profile-characters.json";
import { defaultProfileAppearance } from "@/lib/member-profile/appearance.mjs";
export type ProfileTheme = { start: string; end: string; text: string; mode: "light" | "dark" };
export type ProfileCharacter = { id: string; name: string; category: string; src: string | null };
export type ProfileConnection = { username: string; url: string; displayName?: string; count?: number; manualCount?: number; countSource?: "manual"; subscriberCountHidden?: boolean; statisticsUpdatedAt?: string; verificationExample?: boolean; verified?: boolean };
export type ProfileConnectionMap = Record<string, ProfileConnection>;

export const defaultProfileTheme: ProfileTheme = { ...defaultProfileAppearance, text: "#30372a" };
export const defaultProfileQuote = "Your world.\nYour next move.";
export const profileCharacters: ProfileCharacter[] = [
  { id: "killjoy", name: "Killjoy", category: "VALORANT", src: "/assets/profile-design/characters/killjoy.webp" },
  { id: "jett", name: "Jett", category: "VALORANT", src: "/assets/profile-design/characters/jett.webp" },
  ...importedCharacters.filter(item => !(item.category === "VALORANT" && ["Killjoy", "Jett"].includes(item.name))),
];
export const initialSocialConnections: ProfileConnectionMap = {};
export const initialGameConnections: ProfileConnectionMap = {};
