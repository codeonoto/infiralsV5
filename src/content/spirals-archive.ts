// Historical content transcribed from V3. Source map: docs/realms/EXPANSION-PLAN.md.
const art = (name: string) => `/assets/realms/expanded/${name}.webp`;
export const cityScenes = [
  { name: "The skyline", image: art("blocktown-skyline"), alt: "Editorial illustration of BlockTown's voxel towers" },
  { name: "The school", image: art("blocktown-school"), alt: "Illustration of the BlockTown school and street" },
  { name: "The marketplace", image: art("blocktown-market"), alt: "Illustration of BlockTown's shops and market stalls" },
  { name: "The hospital", image: art("blocktown-hospital"), alt: "Illustration of the BlockTown hospital" },
  { name: "Apartment district", image: art("blocktown-apartments"), alt: "Illustration of BlockTown's apartment towers" },
];
export const osakaScenes = [
  { name: "Osaka castle", image: art("osaka-castle"), alt: "Print illustration of Osaka's tiered castle" },
  { name: "Village life", image: art("osaka-village"), alt: "Print illustration of a fortified Osaka village house" },
  { name: "Temples & rooftops", image: art("osaka-temple"), alt: "Print illustration of Osaka's stone and timber rooftops" },
];
export const citySectors = [
  { name: "A", title: "Trade & market", text: "Server shops, player plot shops and the main marketplace formed the commercial district." },
  { name: "B", title: "A place to live", text: "Modern houses, apartment buildings, girls' and boys' hostels, and the hospital made up the residential district." },
  { name: "C", title: "The city connects", text: "A modern school, highways, roads and public buildings connected BlockTown's infrastructure." },
];
export const spiralsBuilds = [
  { name: "Dragon's Egg Throne", builder: "sunny869", category: "Event build", image: art("egg-throne"), text: "A monumental dragon egg, lifted above a detailed throne and illuminated stone platform." },
  { name: "Medieval Manor", builder: "NotSofyago", category: "Medieval", image: art("medieval-manor"), text: "Timber, stone, planted rooftops and a tall spire turn a house into a layered medieval landmark." },
  { name: "Stone Dragon", builder: "Alpha", category: "Statue", image: "/assets/realms/dragon-editorial.webp", text: "A colossal stone creature, with block-built wings, claws and scales overlooking the landscape." },
  { name: "Modern Villa", builder: "SuniaraYT", category: "Modern", image: art("modern-villa"), text: "Glass balconies, clean white volumes and planted terraces bring modern architecture into Minecraft." },
  { name: "Lakeside Retreat", builder: "NotSofyago", category: "Modern", image: art("lakeside-retreat"), text: "A quieter house from the build gallery, with pitched roofs, greenery and a generous street-facing entrance." },
  { name: "Urban Penthouse", builder: "Shehzada", category: "Modern", image: art("urban-penthouse"), text: "A sculptural city home with projecting floors and blue glass wrapping around its corners." },
  { name: "White Castle", builder: "B_anand", category: "Fantasy", image: art("white-castle"), text: "White stone walls, intricate towers and steep rooftops create a fairy-tale silhouette." },
  { name: "Japanese Pagoda", builder: "HUMLI", category: "Japanese", image: art("japanese-pagoda"), text: "Layered copper-green roofs and warm timber frame a richly detailed community build." },
  { name: "Winter Cottage", builder: "NotSofyago", category: "Winter", image: art("winter-cottage"), text: "Snowy roofs, candy-cane details and warm lanterns give this seasonal cottage its character." },
];
export const monuments = [
  { name: "Shivji Mahadev", builder: "DEADPOOL695224 + rkboss", image: art("shivji"), text: "A large Lord Shiva statue, recorded alongside India Gate, aircraft and Republic Day details." },
  { name: "Bharat Mata", builder: "ALPHA + Notsofaygo", image: art("bharat-mata"), text: "A block-by-block pixel-art tribute with Indian flags and a surrounding patriotic build." },
  { name: "Technoblade Memorial", builder: "ANSH_09", image: art("technoblade"), text: "A community memorial statue honoring the Minecraft creator Technoblade." },
];
export const buildResults = [
  { rank: 1, place: "Winner", title: "Bharat Mata Special Build", team: "ALPHA + NotSofaygo", score: 21, votePercentage: 53, duration: "About 2 weeks", scores: [5, 3, 5, 5, 3], text: "Pixel art, two planes carrying Indian flags, tanks and military aircraft." },
  { rank: 2, place: "Runner-up", title: "Shiv Ji Special Build", team: "TEJAS + RKBOSS", score: 21, votePercentage: 47, duration: "About 2 weeks", scores: [4, 5, 4, 3, 5], text: "Shiv Ji murti, army parade, India Gate, fighter aircraft and INS Vikrant." },
  { rank: 3, place: "Third place", title: "Republic Day Core Build", team: "clyxl", score: 14, votePercentage: null, duration: "About 10 days", scores: [3, 4, 3, 2, 2], text: "A solo build with a parade path, army formations, India Gate, aircraft and INS Vikrant." },
];
export const competitionScores = [
  { name: "ALPHA & NOTSOFAYGO", score: 21, scores: [5, 3, 5, 5, 3] },
  { name: "TEJAS & RKBOSS", score: 21, scores: [4, 5, 4, 3, 5] },
  { name: "CLYXL", score: 14, scores: [3, 4, 3, 2, 2] },
  { name: "NEWYORK", score: 13, scores: [4, 0, 4, 3, 2] },
  { name: "SUNIARA YT", score: 11, scores: [3, 4, 2, 1, 1] },
  { name: "DRAGONS", score: 10, scores: [3, 4, 0, 2, 1] },
  { name: "BADMOSH", score: 6, scores: [2, 4, 0, 0, 0] },
  { name: "ADDUBHAI", score: 4, scores: [2, 0, 2, 0, 0] },
  { name: "PRASHYA GAMER", score: 4, scores: [3, 0, 1, 0, 0] },
  { name: "EVIL TITAN", score: 4, scores: [4, 0, 0, 0, 0] },
];
export const judgingCategories = ["Indian flag", "Military vehicle", "Indian structure", "Environment", "Extras"];
export const arenas = [
  { name: "Mace Arena", image: art("mace-arena"), text: "Heavy attacks, timing and shield-breaking mechanics. An arena for mace combat.", style: "Heavy weapon combat" },
  { name: "Sword Arena", image: art("sword-arena"), text: "Classic sword fighting: combos, critical hits and precise movement.", style: "Classic sword PvP" },
  { name: "BR Arena", image: art("bedrock-arena"), text: "The dedicated Pocket Edition and Bedrock arena, with touch and controller combat in mind.", style: "Bedrock / Pocket Edition" },
];
export const creditedPlayers = [
  { name: "SBlockGamerYT_", role: "BlockTown founder" },
  { name: "ALPHA", role: "Osaka founder · stone dragon · event team" },
  { name: "NOTSOFAYGO", role: "Osaka co-builder · event team" },
  { name: "JKD", role: "Osaka co-builder" },
  { name: "DEADPOOL695224", role: "Shivji build · event team" },
  { name: "RKBOSS", role: "Shivji build · event team" },
  { name: "clyxl", role: "Republic Day solo builder" },
  { name: "sunny869", role: "Dragon's Egg Throne" },
  { name: "ANSH_09", role: "Technoblade memorial" },
  { name: "B_anand", role: "White Castle" },
  { name: "HUMLI", role: "Japanese Pagoda" },
  { name: "SuniaraYT", role: "Modern Villa" },
  { name: "Shehzada", role: "Urban Penthouse" },
  { name: "DarkRadian", role: "Spirals community member" },
  { name: "aman", role: "Spirals community member" },
];
export const communityCredits = ["SBlockGamerYT_", "DarkRadianYT_", "ERAwatBGM", "Rj", "SOM", "RupeshPlays", "Sunnypapa_", "AsianBihari", "MidKniight_", "rajput_bhai", "BadmashJi", "GoldBead", "ARONTEX", "_Tanishk", "DevilSpy_", "FirePrism", "ROYAL_UNI", "ALPHA", "Humli", "missunknown", "tani", "sneha", "preetigamers", "mentaldaaku", "titan", "ANSH_09", "ProKnight", "Clyxl", "NotSofaygo", "Rishabh", "DEADPOOL", "NotDragonSharma", "Evil_Titan", "RKBOSS", "Aman", "Addu", "TOYO", "Shivansh", "SuniaraYT", "shreyanshu15", "_xarmy_", "himanshu0743", "taggerxd", "not_gamer99", "improbhushan69", "royal__69", "cha1tanya", "epic_vampires", "armanbot", "bossnavjyot8", "riteshheree"];
export const draftMessages = [
  { realm: "Spirals MC", role: "A builder's perspective", text: "One more block. One more street. One more reason to call this world home.", image: art("builder-portrait") },
  { realm: "Spirals MC", role: "A fighter's perspective", text: "Meet at the arena. Fight for the hill. Come back for the people.", image: art("fighter-portrait") },
  { realm: "INFIRALS SMP", role: "A community perspective", text: "An open world, a shared beginning, and friendships that outlasted the server.", image: art("builder-portrait") },
  { realm: "Half Heart", role: "A Lifesteal perspective", text: "Every heart mattered. So did the teammates standing beside you.", image: art("fighter-portrait") },
];
