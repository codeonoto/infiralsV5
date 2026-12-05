// Public search copy. Keep planned products and closed servers explicit.
export const homeSearch = {
  title: "Gaming Community, Creators & Esports in India",
  description: "Meet gamers and creators at INFIRALS. Explore our Minecraft server archive, practical guides and esports news, plus plans for creative services and learning.",
};

export const searchPages = [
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
    label: "xSkill", href: "/xskills", title: "xSkill: Digital Learning Coming Soon",
    description: "xSkills is INFIRALS' planned learning platform for editing, design, development and digital skills. Courses and launch details are not yet confirmed.",
    image: { url: "/assets/platforms/xskills-teddy.webp", alt: "INFIRALS xSkills teddy with a notebook" },
  },
  {
    label: "Blogs", href: "/blog", title: "Blogs: Gaming, Wellbeing & Esports",
    description: "Read INFIRALS articles on gaming and wellbeing, Indian esports, and digital learning. Explore research, practical advice and perspectives from our founder.",
    image: { url: "/assets/landing/blog/gaming-sanctuary.webp", alt: "Illustration of a player at a gaming desk at sunset" },
  },
] as const;
