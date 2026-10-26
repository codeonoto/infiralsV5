import "server-only";
import { publicContent } from "./registry";
import { blogPosts } from "@/content/blog";
import { topicLabels } from "./types";

const palettes = {
  valorant: { colour:"#8d354e", soft:"#f2dce5", line:"#cfa4b3", ink:"#412c36", muted:"#735c67" },
  games: { colour: "#786000", soft: "#fff09c", line: "#d7bc4d", ink: "#312a0e", muted: "#6a5b2f" },
  minecraft: { colour: "#255b56", soft: "#d9e8d7", line: "#a6b6a8", ink: "#273d37", muted: "#53615b" },
  creator: { colour: "#315f85", soft: "#d4e4ef", line: "#9fb7c8", ink: "#273b4b", muted: "#526574" },
  esports: { colour: "#9d4935", soft: "#f1d1c6", line: "#d7a998", ink: "#4a342e", muted: "#70605a" },
  wellbeing: { colour: "#72518d", soft: "#e8dbf2", line: "#c5acd8", ink: "#44384e", muted: "#706177" },
  education: { colour: "#956322", soft: "#f6dfb7", line: "#d8b57b", ink: "#4e3e2c", muted: "#76654f" },
};

export function shareCardArticle(id: string) {
  const article = [...publicContent.list("guide"), ...publicContent.list("news")].find(article => article.id === id);
  if (article) return { id, title: article.title, summary: article.summary, path: article.path, image: article.hero?.src ?? null, topic: topicLabels[article.topic], kind: article.kind === "guide" ? "Guide" : "News", author: article.contributors.map(c => c.name).join(", "), portrait: id === "N-GAME-PBZ-20261022" ? "/assets/team/darky.webp" : id === "N-GAME-MW4-LAUNCH-20261022" ? "/assets/team/rupesh.webp" : article.contributors.some(c => c.name.includes("BEAST")) ? "/assets/team/beast.webp" : "/assets/team/sblock-author-hands.webp", illustration: id === "N-ES-BMSD-2026" ? article.media.find(m => m.id === "illustration-n-es-bmsd-2026-team-v2")?.src ?? null : null, ...palettes[article.topic], ...(id === "N-GAME-PBZ-20261022" ? {colour:"#365960",soft:"#dce8e8",line:"#a2b8b9",ink:"#243b3f",muted:"#52676b"} : {}) };
  const post = blogPosts.find(post => "BLOG-" + post.slug === id);
  const topic = post?.topic === "Creators" || post?.topic === "Creator" ? "creator" : post?.topic.toLowerCase();
  return post ? { id, title: post.title, summary: post.excerpt, path: "/blog/" + post.slug, image: post.image, topic: post.topic, kind: "Blog", author: post.author, portrait: "/assets/team/sblock-author-hands.webp", illustration: null, ...palettes[topic as keyof typeof palettes] ?? palettes.wellbeing } : null;
}

export type ShareCardArticle = NonNullable<ReturnType<typeof shareCardArticle>>;
