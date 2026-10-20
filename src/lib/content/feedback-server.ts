import "server-only";
import { blogPosts } from "@/content/blog";
import { publicContent } from "./registry";
import { localContentArticles, localContentAvailable } from "@/lib/dev/content-local-access";
import { createFeedbackHandler } from "./feedback-handler.mjs";
import { FeedbackRepository } from "./feedback-repository.mjs";

export function feedbackEligible(articleId: string, request: Request) {
  if (blogPosts.some(post => "BLOG-" + post.slug === articleId)) return true;
  if (publicContent.list("guide").some(article => article.id === articleId) || publicContent.list("news").some(article => article.id === articleId)) return true;
  return localContentAvailable(request.headers.get("host")) && Object.values(localContentArticles).includes(articleId);
}
export function articleFeedbackRequest(request: Request, articleId: string) {
  let store = null;
  const origin = process.env.CONTENT_FEEDBACK_ORIGIN ?? "";
  const secret = process.env.CONTENT_FEEDBACK_SECRET ?? "";
  if (process.env.CONTENT_FEEDBACK_ENABLED === "true" && origin && secret.length >= 32 && process.env.CONTENT_FEEDBACK_DATABASE_URL) {
    try { store = new FeedbackRepository(process.env.CONTENT_FEEDBACK_DATABASE_URL, process.env.CONTENT_FEEDBACK_DATABASE_CA_PEM); }
    catch { /* Invalid configuration fails closed without logging credentials. */ }
  }
  return createFeedbackHandler({ store, origin, secret, eligible: feedbackEligible })(request, articleId);
}
