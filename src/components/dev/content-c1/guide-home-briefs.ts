import type { GuideBrief } from "./guide-library-model";

// C1-only editorial fixtures. Not a production registry or publishable articles.
export const guideHomeBriefs: GuideBrief[] = [
  { id: "java-smp", topic: "Minecraft", tone: "mint", title: "Set up your first Java SMP server", summary: "A planned guide to setting up a server, joining a world and checking that backups can be restored.", focus: "Server setup", preview: true },
  { id: "paper-plugins", topic: "Minecraft", tone: "butter", title: "Install and troubleshoot Paper plugins safely", summary: "A planned guide to checking plugin compatibility, installing dependencies and rolling back a failed change.", focus: "Plugins & permissions" },
  { id: "obs-recording", topic: "Creator", tone: "lavender", title: "Record your first gaming video in OBS, then prepare a stream", summary: "Plan your first OBS recording, check the audio and watch it back before trying a livestream.", focus: "OBS & recording" },
  { id: "youtube-video", topic: "Creator", tone: "peach", title: "Make and publish your first gaming YouTube video", summary: "A planned guide to editing a gaming video, making an original thumbnail and preparing the upload.", focus: "Video & thumbnails" },
  { id: "tournament-entry", topic: "Esports", tone: "blue", title: "Enter your first amateur esports tournament", summary: "A planned checklist for tournament rules, eligibility, team preparation and check-in.", focus: "Tournament preparation" },
  { id: "team-practice", topic: "Esports", tone: "blush", title: "Build a beginner team practice routine", summary: "A planned routine for team practice, replay review and keeping track of what to work on.", focus: "Practice & review" },
];
