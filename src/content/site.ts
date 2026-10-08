export const discordUrl = "https://discord.gg/J2ZNqmz6Wa";
export const navigation = [
  { label: "Realms", href: "/realms" },
  { label: "Creators", href: "/creators" }, { label: "Esports", href: "/esports" },
  { label: "xStudio", href: "/xstudios" }, { label: "xSkill", href: "/xskills" },
  { label: "Store", href: "/store" },
];
export const pillars = [
  { slug: "realms", name: "Realms", verb: "Play", description: "Worlds we built. Stories we share. Our Minecraft legacy, and everything that comes next.", status: "Explore our legacy", icon: "planet" },
  { slug: "creators", name: "Creators", verb: "Create", description: "A place for your voice. Connect with other creators and find your next collaboration.", status: "Discover the vision", icon: "video" },
  { slug: "esports", name: "Esports", verb: "Compete", description: "A competitive future across PC and mobile. Built around players with something to prove.", status: "Teams in planning", icon: "trophy" },
  { slug: "xstudios", name: "xStudios", verb: "Work", description: "Creative talent meets opportunity. Our planned marketplace for creators and digital professionals.", status: "Planned platform", icon: "spark" },
  { slug: "xskills", name: "xSkills", verb: "Learn", description: "Turn curiosity into capability. A future learning platform for practical, creative, and digital skills.", status: "Planned platform", icon: "book" },
  { slug: "store", name: "Store", verb: "Represent", description: "Take a piece of INFIRALS with you. A new chapter in community merchandise.", status: "Coming soon", icon: "bag" },
] as const;
export const legacy = [
  { name: "INFIRALS SMP", subtitle: "Where it all started", period: "Season 1", description: "Our first public SMP. A shared world where players met, friendships formed, and the INFIRALS story began.", details: ["Public SMP", "No whitelist", "Closed / Legacy"] },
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
    title: "Your voice.\nOur community.", intro: "For the people who make gaming worth watching. Find connection, collaboration, and a shared creative future.",
    label: "INFIRALS Creators", image: "/images/creator-studio.webp", alt: "Concept photograph of a gaming and creator workspace",
    heading: "Make something worth sharing.", body: "We envision a creator network that connects talent, audiences, and ideas. From your first collaboration to a bigger project, community comes first.",
    features: [ { title: "Connect with creators", text: "Meet people who share your craft, exchange ideas, and build relationships beyond a single game." }, { title: "Create together", text: "Explore collaborations, community events, and future INFIRALS projects." }, { title: "Find new possibilities", text: "Promotion, sponsorships, and paid opportunities are part of our long-term creator vision." } ],
    noteTitle: "A network in the making.", note: "Creator profiles and the application process are being prepared. Eligibility, review timelines, and partnership terms are not finalized.",
    closing: "Your next collaboration starts with a conversation.",
  },
  esports: {
    title: "Built for\nthe next match.", intro: "A competitive vision for players across PC and mobile. Help shape the next chapter of INFIRALS Esports.",
    label: "INFIRALS Esports", image: "/images/creator-studio.webp", alt: "Concept photograph of a competitive gaming workspace",
    heading: "Talent deserves a team.", body: "Our ambition is to develop teams across multiple games, with community at the foundation. Active rosters and recruitment details will be shared when confirmed.",
    features: [ { title: "PC competition", text: "Target games include Valorant, Counter-Strike 2, PUBG, Rainbow Six Siege, Minecraft, and EA Sports FC." }, { title: "Mobile competition", text: "BGMI, Call of Duty Mobile, and Free Fire are part of the planned competitive direction." }, { title: "Community events", text: "We aim to bring players together through tournaments and competitions. Each event will have its own published rules." } ],
    noteTitle: "The roster is a future chapter.", note: "Teams, applications, event schedules, and player compensation are not announced. The recruitment form and review process remain in planning.",
    closing: "Meet the community behind the competitive vision.",
  },
  xstudios: {
    title: "Your craft.\nNew possibilities.", intro: "A planned marketplace connecting creators and communities with the people who bring ideas to life.",
    label: "INFIRALS xStudios", image: "/images/creator-studio.webp", alt: "Concept photograph of a creative production workspace",
    heading: "Good ideas need great people.", body: "xStudios is our vision for a standalone creative-services platform. A place for clients to discover talent and freelancers to build around their skills.",
    features: [ { title: "For creators & clients", text: "Find creative and technical support for your content, community, or next project." }, { title: "For freelancers", text: "Showcase your craft across video editing, thumbnails, graphics, animation, and development." }, { title: "For gaming communities", text: "Explore talent for Minecraft builds, server development, web projects, and Discord communities." } ],
    noteTitle: "A vision, still being built.", note: "The marketplace will be a separate application. Hiring, payments, fees, verification, reviews, and dispute policies are not yet defined.",
    closing: "Bring your craft into the conversation.",
  },
  xskills: {
    title: "Stay curious.\nBuild your future.", intro: "A planned learning platform for the creative, practical, and digital skills that move you forward.",
    label: "INFIRALS xSkills", image: "/images/creator-studio.webp", alt: "Concept photograph of a workspace for digital learning",
    heading: "There is always a next skill.", body: "xSkills is our vision for a standalone education platform. Built to connect curious learners with creators and instructors who have something useful to teach.",
    features: [ { title: "Creative skills", text: "Explore the future of learning video editing, design, content creation, and streaming." }, { title: "Technical skills", text: "Web development, game development, and Minecraft development are part of the planned learning direction." }, { title: "Practical growth", text: "Freelancing, esports skills, and broader digital learning can help turn interest into capability." } ],
    noteTitle: "The classroom comes next.", note: "Courses, instructors, pricing, enrollment, certificates, and revenue-sharing policies are not finalized. The learning product will be a separate application.",
    closing: "Find people who are learning alongside you.",
  },
} as const;
