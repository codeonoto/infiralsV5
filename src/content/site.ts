export const discordUrl = "https://discord.gg/J2ZNqmz6Wa";
export const xSkillUrl = "https://xskill.infirals.in/";
export const xSkillLaunchPath = "/xskills";
export const officialProfiles = {
  youtube: "https://www.youtube.com/@infirals",
  instagram: "https://www.instagram.com/infirals/",
  linkedin: "https://www.linkedin.com/company/infirals/",
} as const;
export const esportsInstagramUrl = "https://www.instagram.com/esports_infirals_/";
export const primaryNavigation = [
  { label: "Realms", href: "/realms" },
  { label: "Esports", href: "/esports" },
  { label: "Creators", href: "/creators" },
];
export const navigation = [
  ...primaryNavigation,
  { label: "xStudio", href: "/xstudios" }, { label: "xSkill", href: xSkillLaunchPath },
  { label: "Blogs", href: "/blog" },
];
export const pillars = [
  { slug: "realms", name: "Realms", verb: "Play", description: "Explore our closed Minecraft servers, community builds, and plans for future worlds.", status: "Browse the archive", icon: "planet" },
  { slug: "creators", name: "Creators", verb: "Create", description: "Meet gaming creators, explore their channels, and connect with potential collaborators.", status: "Meet the creators", icon: "video" },
  { slug: "esports", name: "Esports", verb: "Compete", description: "Plans for INFIRALS competitive teams across PC and mobile games.", status: "Teams in planning", icon: "trophy" },
  { slug: "xstudios", name: "xStudios", verb: "Work", description: "A planned freelance marketplace for creators, gaming communities, and digital professionals.", status: "Planned platform", icon: "spark" },
  { slug: "xskills", name: "xSkill", verb: "Learn", description: "Notes, lectures and practice for CBSE and CSE.", status: "Open xSkill", icon: "book" },
  { slug: "store", name: "Store", verb: "Represent", description: "INFIRALS community merchandise. Products and launch details are still to be announced.", status: "Coming soon", icon: "bag" },
] as const;
export const legacy = [
  { name: "INFIRALS SMP", subtitle: "Where it all started", period: "Season 1", description: "Our first public SMP brought players together to build, explore, and make friends. The server is now closed.", details: ["Public SMP", "No whitelist", "Closed / Legacy"] },
  { name: "HALF HEART SMP", subtitle: "Every heart had a story", period: "4 seasons", description: "A competitive Lifesteal experience where taking on an opponent could mean taking their hearts. Four seasons of community memories.", details: ["Lifesteal", "Four seasons", "Closed / Legacy"] },
  { name: "SPIRALS MC", subtitle: "A world worth remembering", period: "July 2025 - May 2026", description: "A semi-public world with kingdoms, player shops, PvP arenas, build competitions, and Java + Bedrock support.", details: ["Whitelist access", "Java + Bedrock", "Closed / Legacy"] },
];
export const team = [
  { name: "Sblock", fullName: "Deepanshu Sahu", role: "Founder", initial: "S" },
  { name: "Beast", fullName: "Co-Founder", role: "Co-Founder", initial: "B" },
  { name: "Rupesh", fullName: "Manager", role: "Manager", initial: "R" },
  { name: "Darky", fullName: "Manager", role: "Manager", initial: "D" },
];
export const pageContent = {
  creators: {
    title: "Meet people.\nCreate together.", intro: "Meet the creators connected with INFIRALS, explore their work, and join the community conversation.",
    label: "INFIRALS Creators", image: "/images/creator-studio.webp", alt: "Concept photograph of a gaming and creator workspace",
    heading: "Find someone to create with.", body: "We are developing a creator network where streamers, storytellers, and digital professionals can exchange ideas and find collaborators.",
    features: [ { title: "Connect with creators", text: "Meet creators with similar interests and exchange feedback on your work." }, { title: "Create together", text: "Explore collaborations, community events, and future INFIRALS projects." }, { title: "Future opportunities", text: "Promotion, sponsorships, and paid opportunities are part of our long-term creator vision." } ],
    noteTitle: "A network in the making.", note: "Creator profiles and the application process are being prepared. Eligibility, review timelines, and partnership terms are not finalized.",
    closing: "Meet other creators on Discord.",
  },
  esports: {
    title: "Built for\nthe next match.", intro: "Explore our plans for INFIRALS esports teams across PC and mobile games.",
    label: "INFIRALS Esports", image: "/images/creator-studio.webp", alt: "Concept photograph of a competitive gaming workspace",
    heading: "Talent deserves a team.", body: "We plan to develop teams across multiple games. Rosters and recruitment details will be announced once confirmed.",
    features: [ { title: "PC competition", text: "Target games include Valorant, Counter-Strike 2, PUBG, Rainbow Six Siege, Minecraft, and EA Sports FC." }, { title: "Mobile competition", text: "BGMI, Call of Duty Mobile, and Free Fire are part of the planned competitive direction." }, { title: "Community events", text: "We aim to bring players together through tournaments and competitions. Each event will have its own published rules." } ],
    noteTitle: "Teams are in planning.", note: "Teams, applications, event schedules, and player compensation are not announced. The recruitment form and review process remain in planning.",
    closing: "Talk to the community about the games you play.",
  },
  xstudios: {
    title: "Your project.\nThe skills it needs.", intro: "A planned marketplace where creators and communities can find freelancers for their projects.",
    label: "INFIRALS xStudios", image: "/images/creator-studio.webp", alt: "Concept photograph of a creative production workspace",
    heading: "Find the skills your project needs.", body: "xStudios is a planned standalone marketplace where clients could find creative services and freelancers could present their work.",
    features: [ { title: "For creators & clients", text: "Find creative and technical support for your content, community, or next project." }, { title: "For freelancers", text: "Show your work in video editing, thumbnails, graphics, animation and development." }, { title: "For gaming communities", text: "Explore talent for Minecraft builds, server development, web projects, and Discord communities." } ],
    noteTitle: "The marketplace is planned.", note: "The marketplace will be a separate application. Hiring, payments, fees, verification, reviews, and dispute policies are not yet defined.",
    closing: "Talk about your work with the community.",
  },
  xskills: {
    title: "Learn a skill.\nTry it in a project.", intro: "A planned learning platform covering creative, practical, and digital skills.",
    label: "INFIRALS xSkills", image: "/images/creator-studio.webp", alt: "Concept photograph of a workspace for digital learning",
    heading: "Learn by making something.", body: "xSkills is a planned standalone education platform connecting learners with creators and instructors who teach practical skills.",
    features: [ { title: "Creative skills", text: "Video editing, design, content creation, and streaming are proposed learning areas." }, { title: "Technical skills", text: "Web development, game development, and Minecraft development are part of the planned learning direction." }, { title: "Other proposed subjects", text: "Freelancing, esports skills, and other digital subjects are also under consideration." } ],
    noteTitle: "Courses are still in planning.", note: "Courses, instructors, pricing, enrollment, certificates, and revenue-sharing policies are not finalized. The learning product will be a separate application.",
    closing: "Find people who are learning alongside you.",
  },
} as const;
