import { founderBiographies } from "./founder-biographies";

export type BlogParagraph = { text: string; citations?: number[] };
export type BlogSection = {
  id: string;
  title: string;
  paragraphs: BlogParagraph[];
  tone?: "white" | "gray" | "dark";
  cards?: { title: string; body: string }[];
  image?: { src: string; alt: string };
};
export type BlogPost = {
  accent?:string;imageStyle?:{objectPosition:string;transform:string;transformOrigin:string};
  authorProfiles?: import("@/lib/content/author-profile").PublicAuthorProfile[];
  slug: string;
  title: string;
  excerpt: string;
  topic: "Wellbeing" | "Esports" | "Education" | "Creators" | "Creator" | "Minecraft";
  format: "Guide" | "Analysis" | "Opinion";
  layout: "split" | "bands" | "editorial";
  image: string;
  imageAlt: string;
  author: string;
  published: string;
  sections: BlogSection[];
  sources: { title: string; url: string }[];
};

export const blogAuthor = {
  name: "Deepanshu Sahu",
  alias: "sblockgamer",
  portrait: "/assets/team/sblock-author-hands.webp",
  role: "Founder, INFIRALS",
  biography: founderBiographies.Sblock,
  channel: "https://www.youtube.com/@SBlockGamer",
};

export const blogPosts: BlogPost[] = [
  {
    slug: "gaming-stress-and-finding-balance",
    title: "PRESS PAUSE ON THE PRESSURE. HOW GAMING CAN HELP YOU RESET.",
    excerpt: "A look at gaming as a break from everyday stress, what the research says, and how to keep play in balance.",
    topic: "Wellbeing", format: "Guide", layout: "split",
    image: "/assets/landing/blog/gaming-sanctuary.webp", imageAlt: "Illustration of a player enjoying Minecraft in a quiet room at sunset",
    author: blogAuthor.name, published: "2026-10-09",
    sources: [
      { title: "Egami et al. (2024), Nature Human Behaviour: gaming and mental well-being in Japan", url: "https://www.nature.com/articles/s41562-024-01948-y" },
      { title: "Oxford Internet Institute (2022): play time and well-being", url: "https://www.oii.ox.ac.uk/major-new-study-finds-little-evidence-for-causal-connection-between-well-being-and-video-game-playing/" },
      { title: "World Health Organization: understanding gaming disorder", url: "https://www.who.int/standards/classifications/frequently-asked-questions/gaming-disorder" },
    ],
    sections: [
      { id: "a-breathing-space", title: "A LITTLE ROOM TO BREATHE", paragraphs: [
        { text: "After a difficult exam, conversation, or day at work, a game can offer a welcome change of focus. Building a shelter, solving a puzzle, or helping a friend finish a level gives you a clear task to settle into for a while." },
        { text: "Gaming can be part of a relaxing evening. Pay attention to how you feel afterwards: rested and ready to return to your day, or more frustrated and tired. That matters more than whether you won the last match." },
      ], cards: [
        { title: "CHOOSE", body: "Pick the experience that fits your mood." },
        { title: "CONNECT", body: "Spend time with people you enjoy." },
        { title: "PAUSE", body: "Leave room for sleep, movement, and meals." },
        { title: "RETURN", body: "Notice how you feel after you stop." },
      ] },
      { id: "what-research-says", title: "THE RESEARCH HAS NUANCE", paragraphs: [
        { text: "A 2024 study in Nature Human Behaviour used console lotteries in Japan during 2020–2022 as a natural experiment. It found improvements in mental well-being associated with gaining access to consoles and playing games. The effects varied between consoles and groups of participants. Its pandemic setting matters; it is not a promise that every game will reduce every person’s stress.", citations: [1] },
        { text: "A separate Oxford-led study in 2022, using play data from nearly 39,000 adult players, found little to no evidence that time spent playing caused changes in well-being. Together, these findings argue against a simple formula of more hours equals more happiness. The experience and the person matter.", citations: [2] },
        { text: "So treat gaming as a leisure activity you can reflect on, rather than a prescribed treatment. Enjoyment, choice, and the way a session fits into your life are more useful starting points than chasing a universal number of hours." },
      ] },
      { id: "choose-your-reset", title: "YOUR RESET DOESN’T NEED A RANK", paragraphs: [
        { text: "If competition leaves you tense, another ranked match may not be the break you need. You could try a slower exploration game, a creative Minecraft build, a puzzle, or a familiar single-player story. The point is to choose an experience you actually want, rather than another task you feel obliged to finish." },
        { text: "A shared experience can also be a reason to spend time with friends. Co-op does not have to mean chasing perfect results. It can mean laughing at a missed jump, building something ridiculous, or simply talking while you play. Choose company that makes the session enjoyable; mute or leave spaces that turn it into an argument." },
      ], image: { src: "/assets/landing/blog/sunset-builders.webp", alt: "Illustration of two friends building together in a lantern-lit Minecraft world at sunset" } },
      { id: "keep-the-rest-of-life", title: "KEEP THE REST OF YOUR LIFE IN THE LOOP", paragraphs: [
        { text: "Before starting, decide where the session fits: after a task, between commitments, or during an evening with friends. Choose a stopping point you can recognise. When you finish, check whether you still have time for the people, responsibilities, and rest that matter to you." },
        { text: "The WHO describes gaming disorder through impaired control, increasing priority over other activities, and continuing despite harmful consequences, with significant disruption to everyday functioning. That is different from simply enjoying games or playing frequently. If gaming repeatedly disrupts your life, or distress persists beyond it, talking to a qualified professional can help.", citations: [3] },
      ] },
      { id: "bring-the-calm-back", title: "BRING THE CALM BACK WITH YOU", paragraphs: [
        { text: "After the final match, do one small thing that reconnects you with the day: stretch, get a drink, message a friend, or write down the next task. You do not have to solve every tension in one evening. A break can still be useful when it helps you return with a little more room to think." },
        { text: "At INFIRALS, we value spending time with other players as much as playing the game. Enjoy the session, look out for one another, and leave time for your responsibilities and rest." },
      ] },
    ],
  },
  {
    slug: "india-mobile-esports-and-the-pc-gap",
    title: "INDIA’S ESPORTS GAP: WHY MOBILE HAS MOMENTUM AND PC NEEDS A WIDER DOOR.",
    excerpt: "Hardware access, regular competition, and consistent practice all affect who can take part in esports.",
    topic: "Esports", format: "Analysis", layout: "bands",
    image: "/assets/landing/blog/esports-victory.webp", imageAlt: "Illustration of PC esports teammates celebrating under blue and purple stage lights",
    author: blogAuthor.name, published: "2026-10-09",
    sources: [
      { title: "KRAFTON India: official esports events and tournament history", url: "https://krafton.in/esports/" },
      { title: "Riot Games: VALORANT competitive structure and South Asia pathway", url: "https://competitiveops.riotgames.com/en-US/VALORANT" },
    ],
    sections: [
      { id: "access-before-aim", title: "BEFORE THE AIM, THERE’S ACCESS", paragraphs: [
        { text: "Access is one possible reason mobile esports can feel more within reach for Indian players. Someone who already owns a suitable phone may need fewer new purchases to start than someone assembling a PC setup. This is an argument about entry costs, rather than the relative talent of mobile and PC players." },
        { text: "A PC player may need a machine, monitor, peripherals, a place to use them, and reliable connectivity before meaningful practice begins. A phone can make that first step simpler for someone who already owns it. Neither route is free, and serious mobile competition has its own demands: performance, heat, connection quality, and consistent practice." },
        { text: "It is more useful to ask what prevents interested PC players from starting and staying in competition. Equipment is one barrier; access to practice, teammates, and regular events also matters." },
      ] },
      { id: "competition-builds-habits", title: "A CALENDAR GIVES AMBITION SOMEWHERE TO GO", tone: "gray", paragraphs: [
        { text: "Mobile competition has visible examples of recurring support. KRAFTON India’s official history lists BGIS, BMPS, and other BGMI competitions across multiple years, alongside open-to-professional participation. Those are concrete events players can recognise and follow; they do not, by themselves, establish that mobile has reached a permanent peak.", citations: [1] },
        { text: "A repeatable competitive calendar gives a team a reason to practise together. Streams give spectators players to follow. Familiar events give new competitors a clearer sense of what the next step looks like. Our view is that these connections can reinforce each other: participation makes stories, stories attract attention, and attention helps organisers sustain competition." },
      ], cards: [
        { title: "MOBILE ENTRY", body: "An existing phone can lower the first hardware hurdle. Consistency still needs practice, connectivity, and a suitable device." },
        { title: "PC ENTRY", body: "A dedicated setup creates a larger initial hurdle. Shared equipment and reliable practice spaces can make that hurdle easier to cross." },
      ] },
      { id: "pc-is-not-absent", title: "PC HAS A PATH. MORE PEOPLE NEED TO REACH IT.", paragraphs: [
        { text: "PC esports in India is not absent. Riot’s official VALORANT structure includes a South Asia Challenger League covering India, with Premier forming part of its amateur-to-professional pathway. The opportunity exists; access to a circuit and the ability to sustain preparation for it are different things.", citations: [2] },
        { text: "For a developing team, entry fees or hardware are only part of the problem. Coaching, useful scrims, review time, a stable roster, and travel can also be difficult to organise. A few headline events cannot replace that everyday work. An aspiring player needs regular chances to learn, not just a tournament poster to admire." },
      ] },
      { id: "build-the-middle", title: "BUILD THE MIDDLE, NOT JUST THE STAGE", tone: "dark", paragraphs: [
        { text: "We would start with shared practice spaces, transparent local leagues, and affordable sessions on maintained equipment. Give amateur teams a calendar they can plan around. Publish rules early, explain eligibility, handle disputes fairly, and make the route from a local competition to a larger one easy to understand." },
        { text: "Support should reach beyond the strongest current roster. Coaches can teach review habits, organisers can keep schedules dependable, and communities can welcome new players without treating inexperience as a joke. Digital talent includes broadcast, editing, design, analysis, and event operations as well as playing." },
      ], cards: [
        { title: "ACCESS", body: "Shared equipment and dependable practice spaces." },
        { title: "PRACTICE", body: "Coaching, scrims, review, and a sustainable schedule." },
        { title: "COMPETE", body: "Regular local events with clear rules and progression." },
      ] },
      { id: "room-for-both", title: "ROOM FOR BOTH SCREENS", paragraphs: [
        { text: "India does not have to choose one device to take esports seriously. Mobile participation can be a strength while PC opportunities expand. The useful challenge is to make a player’s next step depend less on the equipment they happen to own and more on the effort they can put into their craft." },
        { text: "For INFIRALS, this means considering how players across games can access teammates, practice, and competition as we develop our esports plans." },
      ] },
    ],
  },
  {
    slug: "esports-belongs-in-the-school-conversation",
    title: "“PADHAI KARO” ISN’T THE WHOLE PLAN. LET’S MAKE ROOM FOR ESPORTS EDUCATION.",
    excerpt: "A school esports lab should teach teamwork, responsibility, and digital craft. Here is how a supervised pilot could begin.",
    topic: "Education", format: "Opinion", layout: "editorial",
    image: "/assets/landing/blog/classroom-conversation.webp", imageAlt: "Concept illustration of a student with a gaming laptop speaking with a teacher in a classroom",
    author: blogAuthor.name, published: "2026-10-09",
    sources: [
      { title: "Ministry of Education: National Education Policy 2020", url: "https://www.education.gov.in/sites/upload_files/mhrd/files/nep/NEP_Final_English.pdf" },
      { title: "Riot Games: competitive pathways and organised amateur play", url: "https://competitiveops.riotgames.com/en-US/VALORANT" },
    ],
    sections: [
      { id: "the-familiar-conversation", title: "THE CONVERSATION MANY PLAYERS KNOW", paragraphs: [
        { text: "“Padhai karo, khelne se kya hoga?” For a young person excited about games, that response can close a conversation before it starts. A parent may be worried about exams, unstable careers, or too much screen time. A student may hear that their interest has no value. Both deserve a better discussion than a quick dismissal." },
        { text: "We should not pretend every Indian family thinks the same way, or that traditional sport has no support. The issue is the pressure to treat interests outside academics as distractions unless they produce an obvious result. Esports enters that conversation with an extra hurdle: to someone unfamiliar with it, structured competition can look identical to an evening of casual play." },
        { text: "Our argument is that schools can make the distinction visible. Studying and playing responsibly can coexist. A school programme should offer supervised learning and exploration, not promise students a professional contract." },
      ] },
      { id: "education-beyond-the-score", title: "TEACH THE WORK BEHIND THE SCORE", tone: "gray", paragraphs: [
        { text: "India’s National Education Policy 2020 includes sports-integrated learning and emphasises collaboration, teamwork, responsibility, and self-discipline. It does not make the esports-lab proposal in this article a national requirement. It does give us a useful educational question: what could a carefully designed programme help students practise?", citations: [1] },
        { text: "A team can practise explaining a decision, listening to feedback, reviewing a mistake, and keeping commitments. Students interested in production could make match graphics, record a commentary segment, or manage an event schedule. These are proposed learning activities, not proof that every game automatically teaches transferable skills." },
      ] },
      { id: "start-with-a-pilot", title: "START WITH A CLUB. THEN BUILD THE LAB.", paragraphs: [
        { text: "For a school that wants to begin, our proposal is a supervised, time-bounded club. Use suitable existing equipment where possible, and check game age ratings, account rules, licensing, and safeguarding requirements before choosing titles." },
        { text: "A lab needs more than powerful computers. Plan for reliable networking, maintenance, comfortable seating, accessible controls, breaks, and a teacher who can supervise the activity. Set clear behaviour expectations, protect student information, and avoid programmes built around gambling or spending money to participate." },
        { text: "Access should not depend on a student owning an expensive device at home. Rotate roles and equipment fairly. Welcome students who prefer analysis, art, or commentary to playing. Physical activity, homework, and sleep still belong in the schedule." },
      ], cards: [
        { title: "01 / PLAN", body: "Agree learning goals, supervision, suitable games, and family communication." },
        { title: "02 / PILOT", body: "Run a small club with shared equipment, clear sessions, and inclusive roles." },
        { title: "03 / REVIEW", body: "Check participation, conduct, student feedback, and the effect on schoolwork." },
        { title: "04 / EXPAND", body: "Grow equipment and inter-school activities only when the pilot earns support." },
      ] },
      { id: "earn-trust", title: "PARENTS NEED A PLAN THEY CAN SEE", tone: "dark", paragraphs: [
        { text: "Invite families to see what students do. Show a practice timetable, a match review, an edited broadcast, and the rules for conduct. Explain who supervises sessions and how concerns are handled. Trust is easier to build when the programme has visible boundaries and useful work to discuss." },
        { text: "Riot describes an organised amateur competition pathway through Premier and Challengers. Such a pathway does not guarantee employment. Career discussions should make that clear while allowing students to explore gaming-related interests alongside their academic options.", citations: [2] },
      ] },
      { id: "expand-with-purpose", title: "EXPAND THE OPPORTUNITY, NOT THE HYPE", paragraphs: [
        { text: "Once a pilot works, neighbouring schools could share event rules, equipment access, or teacher training. Colleges, responsible community organisers, and local technology partners could support workshops without making recruitment or expensive purchases the price of entry. Expansion should follow evidence from the programme, rather than a promise that every child will become a champion." },
        { text: "INFIRALS would like to see more discussion between schools, families, and gaming communities about these proposals. A useful starting point is to agree on learning goals, supervision, and how a pilot would be evaluated." },
      ] },
    ],
  },
];

export function getBlogPost(slug: string) {
  return blogPosts.find(post => post.slug === slug);
}

export function blogReadingTime(post: BlogPost) {
  const words = post.sections.flatMap(section => section.paragraphs.map(paragraph => paragraph.text)).join(" ").split(/\s+/).length;
  return Math.max(1, Math.ceil(words / 200));
}
