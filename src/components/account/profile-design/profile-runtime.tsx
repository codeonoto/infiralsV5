"use client";
import type {UploadProgress} from "@/lib/member-profile/client";

import { createContext, useContext } from "react";

export type Crop = { left: number; top: number; width: number; height: number } | null;
export type FriendAction = "send" | "accept" | "decline" | "cancel" | "remove" | "block" | "unblock";
export type NotificationPreferences = { community: boolean; games: boolean; requests?:boolean;mentions?:boolean;system?:boolean };
export type DiscordAccount = { username: string; url: string; visible: boolean };
export type ProfileRuntime = {
  gameIds: string[];
  galleryIds: string[];
  uploadsAvailable: boolean;
  mediaAvailable: boolean;
  busy: boolean;
  favoriteSaving?:boolean;
  librarySaving?:boolean;
  importSteam?: (appids: number[], requestKey: string, refresh?: boolean) => Promise<void>;
  upload: (file: File, kind: "avatar" | "character", crop: Crop, onProgress?:(progress:UploadProgress)=>void) => Promise<string>;
  disconnect: (provider: string) => Promise<void>;
  saveConnection: (provider: string, flowId: string) => Promise<void>;
  saveManualCount: (provider: string, count: number | null, label: string, url: string) => Promise<void>;
  saveManualLink: (provider: string, label: string, url: string, count: number | null) => Promise<void>;
  discord: DiscordAccount | null;
  setDiscordVisible: (visible: boolean) => Promise<void>;
  refreshDiscord: () => Promise<void>;
  friend: (username: string, action: FriendAction) => Promise<void>;
  nextRenameAt: string | null;
  rename: (username: string) => Promise<void>;
  birthday: boolean;
  savedBirthday: boolean;
  notifications: NotificationPreferences;
  savedNotifications: NotificationPreferences;
  setNotifications: (value: NotificationPreferences) => void;
  defaultAvatarURL?: string;
  ownerKey: string;
  navigate: (section: string) => void;
  setBirthday: (value: boolean) => void;
  savePreferences: (next?:{birthday?:boolean;notifications?:NotificationPreferences}) => Promise<void>;
};
export const ProfileRuntimeContext = createContext<ProfileRuntime | null>(null);
export function useProfileRuntime() { return useContext(ProfileRuntimeContext); }

