import { xSkillLaunchPath } from "./site";

// Public search copy. Keep planned products and closed servers explicit.
export const homeSearch = {
  title: "Gaming Community, Creators & Esports in India",
  description: "Explore INFIRALS’ Minecraft server archive, gaming guides and esports coverage. Study with free CBSE and computer science notes on xSkill.",
};

export const xSkillSearch = {
  label: "xSkill",
  href: xSkillLaunchPath,
  title: "xSkill Free CBSE and Computer Science Notes",
  description: "Read free CBSE notes for Classes 8, 11 and 12 on xSkill by INFIRALS. Explore computer science and beginner programming notes. Start reading without an account.",
  image: { url: "/assets/xskill-launch/cbse-library.webp", width: 1000, height: 550, alt: "The xSkill CBSE study notes library" },
} as const;

export const searchPages = [
  xSkillSearch,
  {
    label: "Realms", href: "/realms", title: "Realms: Minecraft Worlds & Community History",
    description: "Revisit INFIRALS SMP, four Half Heart SMP seasons and Spirals MC. Explore community builds, player stories and the archive of our now-closed Minecraft servers.",
    image: { url: "/assets/realms/osaka-editorial.webp", width: 1672, height: 941, alt: "Illustration of Osaka, a Spirals MC community build" },
  },
  {
    label: "Creators", href: "/creators", title: "Creators: Gaming Channels & Collaboration",
    description: "Meet the INFIRALS creator roster, watch their gaming videos and find out how to introduce your channel through the Creator Program.",
    image: { url: "/images/creator-studio.webp", alt: "Concept image of a gaming creator's workspace" },
  },
  {
    label: "Esports", href: "/esports", title: "Esports: Tournament Schedules, Results & News",
    description: "Browse esports schedules, standings and tournament results for BGMI, PUBG Mobile, Free Fire MAX, COD Mobile, VALORANT, CS2 and PUBG: BATTLEGROUNDS.",
    image: { url: "/assets/esports/infirals-esports-instagram.webp", alt: "INFIRALS Esports" },
  },
  {
    label: "xStudio", href: "/xstudios", title: "xStudio: Creative & Technical Services",
    description: "xStudio is INFIRALS' planned marketplace for video editing, design, development and Minecraft services for creators and communities. Coming soon.",
    image: { url: "/assets/platforms/xstudio-teddy.webp", alt: "INFIRALS xStudio teddy with a drawing tablet" },
  },
  {
    label: "Blogs", href: "/blog", title: "Blogs: Gaming, Wellbeing & Esports",
    description: "Read INFIRALS articles on gaming and wellbeing, Indian esports, and digital learning. Explore research, practical advice and perspectives from our founder.",
    image: { url: "/assets/landing/blog/gaming-sanctuary.webp", alt: "Illustration of a player at a gaming desk at sunset" },
  },
] as const;
