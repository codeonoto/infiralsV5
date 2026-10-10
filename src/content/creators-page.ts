import { creators, type CreatorProfile } from "./creators";
import snapshots from "./creator-channel-snapshots.json";
import apiSnapshots from "./creator-api-snapshots.json";
import type { PublicChannelStats } from "@/lib/youtube-public";

export type ChannelSnapshot = { channelId?: string; subscribers: string | null; uploads: string | null; checkedAt: string; highestSample: { id: string; title: string; views: string; type: string } | null; sampleSize: number; source: string };
export type PageCreator = CreatorProfile & { realName?: string; snapshot?: ChannelSnapshot; apiSnapshot?: PublicChannelStats };
const names: Record<string, string> = { sblockgamer: "Deepanshu Sahu", "dark-radian": "Piyush Raj", "rupesh-plays": "Rupesh Anuskward" };
export const pageCreators: PageCreator[] = [...creators, { id: "toyo", name: "TOYO", gender: "male" as const, avatar: "/assets/creators/toyo-avatar.webp", tags: ["MINECRAFT", "CHALLENGES", "GAMEPLAY"], message: "Minecraft gameplay, intense challenges, and a different perspective on every adventure.", socials: { youtube: "https://www.youtube.com/@TOYO444KING", instagram: null, discord: null } }].map(creator => ({ ...creator, realName: names[creator.id], snapshot: (snapshots as Record<string, ChannelSnapshot>)[creator.id], apiSnapshot: (apiSnapshots as Record<string, PublicChannelStats>)[creator.id] }));
