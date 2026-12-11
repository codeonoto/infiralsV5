export type TeamSocial = { platform: "youtube" | "instagram" | "discord" | "twitter" | "github" | "linkedin"; href: string };
export type TeamMember = {
  name: string; realName: string; role: string; alias: string; portrait: string; portraitOffset: string;
  profileId: string; dob: string; dobPending?: boolean; address: string; description: string; socials: TeamSocial[];
};

export const founderProfileId = "deepanshu-sahu";

export const founder: TeamMember = {
  name: "Sblock", realName: "Deepanshu Sahu", role: "Founder", alias: "SBlockGamer",
  portrait: "/assets/team/sblock.webp", portraitOffset: "0px", profileId: "INF-TEAM-01", dob: "04 Dec 2003", address: "MP, India",
  description: "I founded INFIRALS after getting to know people through shared games and Minecraft worlds. I want us to keep those connections as we work on plans for creators, esports and learning.",
  socials: [{ platform: "youtube", href: "https://www.youtube.com/@SBlockGamer" }, { platform: "instagram", href: "https://www.instagram.com/_ig_sblockgamer__/" }, { platform: "discord", href: "https://discord.gg/J2ZNqmz6Wa" }, { platform: "twitter", href: "#" }, { platform: "github", href: "#" }, { platform: "linkedin", href: "#" }],
};

// User-supplied names, dates and addresses. Profile IDs are display references.
// Unconfirmed dates are omitted from the rendered card.
export const teamMembers: TeamMember[] = [
  founder,
  {
    name: "Beast", realName: "Priyanshu Sahu", role: "Co-Founder", alias: "Beast",
    portrait: "/assets/team/beast.webp", portraitOffset: "0px", profileId: "INF-TEAM-02", dob: "16 Aug 2007", address: "MP, India",
    description: "I’m Priyanshu Sahu, known as Beast, Co-Founder of INFIRALS. I work with our founding team to bring players, creators and communities together.",
    socials: [{ platform: "instagram", href: "#" }, { platform: "discord", href: "#" }, { platform: "github", href: "#" }, { platform: "linkedin", href: "#" }],
  },
  {
    name: "Rupesh", realName: "Rupesh Anuskward", role: "Manager", alias: "Rupesh",
    portrait: "/assets/team/rupesh.webp", portraitOffset: "-10px", profileId: "INF-TEAM-03", dob: "01 Jan 2000", dobPending: true, address: "MH, India",
    description: "I’m Rupesh Anuskward, known here as Rupesh. I’m a Manager on the INFIRALS core team, helping decide where the community goes next.",
    socials: [{ platform: "youtube", href: "https://www.youtube.com/@rupeshplays69" }, { platform: "instagram", href: "#" }, { platform: "discord", href: "#" }],
  },
  {
    name: "Darky", realName: "Piyush Raj", role: "Manager", alias: "Darky",
    portrait: "/assets/team/darky.webp", portraitOffset: "0px", profileId: "INF-TEAM-04", dob: "01 Jan 2000", dobPending: true, address: "UP, India",
    description: "I’m Piyush Raj, known as Darky. I’m a Manager on the INFIRALS core team and work with the community on what comes next.",
    socials: [{ platform: "youtube", href: "https://www.youtube.com/@Dark_Radian" }, { platform: "instagram", href: "#" }, { platform: "discord", href: "#" }],
  },
];
