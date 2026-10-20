// Owner-authorized local website view. This does not alter public eligibility.
export const localContentArticles: Record<string, string> = {
  "/guides/minecraft/java-smp-server-setup": "G-MC-01",
  "/guides/minecraft/paper-plugin-installation-troubleshooting": "G-MC-02",
  "/guides/creator/obs-first-gaming-recording-stream": "G-CR-01",
  "/guides/creator/first-gaming-youtube-video-thumbnail": "G-CR-02",
  "/guides/esports/amateur-tournament-entry-checklist": "G-ES-01",
  "/guides/esports/beginner-team-practice-routine": "G-ES-02",
  "/news/esports/soul-win-bmsd-2026": "N-ES-BMSD-2026",
};
export function localContentAvailable(host: string | null, mode = process.env.NODE_ENV) {
  return mode === "development" && /^(localhost|127\.0\.0\.1|\[::1\]):3001$/.test(host ?? "");
}
export function localContentPath(path: string) {
  return Object.hasOwn(localContentArticles, path) || ["/guides", "/guides/minecraft", "/guides/creator", "/guides/esports", "/news", "/news/esports"].includes(path);
}
