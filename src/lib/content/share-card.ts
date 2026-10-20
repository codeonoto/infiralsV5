import "server-only";
import { publicContent } from "./registry";
import { blogPosts } from "@/content/blog";
import { topicLabels } from "./types";

export function shareCardArticle(id: string) {
  const article = [...publicContent.list("guide"), ...publicContent.list("news")].find(article => article.id === id);
  if (article) return { id, title: article.title, path: article.path, image: article.hero?.src ?? null, topic: topicLabels[article.topic], kind: article.kind === "guide" ? "Guide" : "News", colour: article.topic === "minecraft" ? "#255b56" : article.topic === "creator" ? "#285c8f" : "#a33f2c" };
  const post = blogPosts.find(post => "BLOG-" + post.slug === id);
  return post ? { id, title: post.title, path: "/blog/" + post.slug, image: post.image, topic: post.topic, kind: "Blog", colour: post.topic === "Esports" ? "#a33f2c" : post.topic === "Minecraft" ? "#255b56" : ["Creators", "Creator"].includes(post.topic) ? "#285c8f" : "#75509a" } : null;
}
