export type TeamSocial = { platform: "youtube" | "instagram" | "discord" | "twitter" | "github" | "linkedin"; href: string };
export type TeamMember = {
  name: string; realName: string; role: string; alias: string; portrait: string; portraitOffset: string;
  profileId: string; dob: string; dobPending?: boolean; address: string; description: string; socials: TeamSocial[];
};

// User-supplied names, dates and addresses. Profile IDs are display references.
// Unconfirmed dates are omitted from the rendered card.
export const teamMembers: TeamMember[] = [
  {
    name: "Sblock", realName: "Deepanshu Sahu", role: "Founder", alias: "SBlockGamer",
    portrait: "/assets/team/sblock.webp", portraitOffset: "0px", profileId: "INF-TEAM-01", dob: "04 Dec 2003", address: "MP, India",
    description: "I founded INFIRALS to bring gaming, creativity, and community into one connected direction. The connections we formed through shared games and Minecraft worlds became the starting point for the broader ecosystem we are building toward.",
    socials: [{ platform: "youtube", href: "https://www.youtube.com/@SBlockGamer" }, { platform: "instagram", href: "https://www.instagram.com/_ig_sblockgamer__/" }, { platform: "discord", href: "https://discord.gg/J2ZNqmz6Wa" }, { platform: "twitter", href: "#" }, { platform: "github", href: "#" }, { platform: "linkedin", href: "#" }],
  },
  {
    name: "Beast", realName: "Priyanshu Sahu", role: "Co-Founder", alias: "Beast",
    portrait: "/assets/team/beast.webp", portraitOffset: "0px", profileId: "INF-TEAM-02", dob: "16 Aug 2007", address: "MP, India",
    description: "I’m Priyanshu Sahu, known as Beast, and I’m the Co-Founder of INFIRALS. Together with our founding team, I’m working toward bringing players, creators, and communities together.",
    socials: [{ platform: "instagram", href: "#" }, { platform: "discord", href: "#" }, { platform: "github", href: "#" }, { platform: "linkedin", href: "#" }],
  },
  {
    name: "Rupesh", realName: "Rupesh Anuskward", role: "Manager", alias: "Rupesh",
    portrait: "/assets/team/rupesh.webp", portraitOffset: "-10px", profileId: "INF-TEAM-03", dob: "01 Jan 2000", dobPending: true, address: "MH, India",
    description: "I’m Rupesh Anuskward, known in the community as Rupesh. As a Manager in the INFIRALS core team, I’m part of the people behind our shared direction.",
    socials: [{ platform: "youtube", href: "https://www.youtube.com/@rupeshplays69" }, { platform: "instagram", href: "#" }, { platform: "discord", href: "#" }],
  },
  {
    name: "Darky", realName: "Piyush Raj", role: "Manager", alias: "Darky",
    portrait: "/assets/team/darky.webp", portraitOffset: "0px", profileId: "INF-TEAM-04", dob: "01 Jan 2000", dobPending: true, address: "UP, India",
    description: "I’m Piyush Raj, known as Darky. As a Manager in the INFIRALS core team, I’m part of the community shaping our next chapter together.",
    socials: [{ platform: "youtube", href: "https://www.youtube.com/@Dark_Radian" }, { platform: "instagram", href: "#" }, { platform: "discord", href: "#" }],
  },
];
