import type { ContentKind, ContentTopic } from "./types";

const descriptions: Record<ContentKind, { all: string } & Partial<Record<ContentTopic, string>>> = {
  guide: {
    all: "Practical guides for Minecraft servers, gaming videos and amateur esports. Follow setup steps, checklists and troubleshooting advice with linked sources.",
    minecraft: "Set up a private Java SMP server, manage Paper plugins and troubleshoot common problems. Read Minecraft server guides with setup steps and backup advice.",
    creator: "Learn to record gameplay in OBS, prepare a stream and plan your first gaming YouTube video and thumbnail. Follow INFIRALS' beginner creator guides.",
    esports: "Prepare for an amateur esports tournament and build a beginner team practice routine. Use entry checklists and focused drills with clear next steps.",
  },
  news: {
    valorant: "VALORANT patch coverage from INFIRALS: map changes, competitive systems, agent updates and known issues, with links to Riot Games’ official notes.",
    all: "Read gaming updates and esports reports from INFIRALS, including tournament results, qualification explainers and game previews with source links.",
    esports: "Follow PUBG Mobile and BGMI tournament coverage from INFIRALS, with standings, qualification routes and event explainers backed by linked sources.",
    games: "Read INFIRALS game news and previews, including release details, gameplay features and PC requirements. Check the source links behind each report.",
    minecraft: "Read Minecraft news from INFIRALS, covering official Java and Bedrock snapshots, game drops, server changes and community updates with source links.",
  },
};

export function contentIndexDescription(kind: ContentKind, topic?: ContentTopic) {
  return (topic && descriptions[kind][topic]) || descriptions[kind].all;
}
