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
  let databaseUrl = process.env.CONTENT_FEEDBACK_DATABASE_URL;
  const ca = process.env.CONTENT_FEEDBACK_DATABASE_CA_PEM;
  // Local feedback fixtures must never become the production database target.
  if (process.env.NODE_ENV === "production" && databaseUrl) {
    try {
      if (["localhost", "127.0.0.1", "[::1]"].includes(new URL(databaseUrl).hostname)) {
        databaseUrl = undefined;
      }
    } catch { databaseUrl = undefined; }
  }
  if (process.env.CONTENT_FEEDBACK_ENABLED === "true" && origin && secret.length >= 32 && databaseUrl) {
    try { store = new FeedbackRepository(databaseUrl, ca); }
    catch { /* Invalid configuration fails closed without logging credentials. */ }
  }
  return createFeedbackHandler({ store, origin, secret, eligible: feedbackEligible })(request, articleId);
}
