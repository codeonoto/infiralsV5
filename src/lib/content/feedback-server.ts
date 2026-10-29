import {publicWorkspace} from "./published-workspace";
import {articlePublicId} from "../admin/article-editor-model";
import "server-only";
import { blogPosts } from "@/content/blog";
import { publicContent } from "./registry";
import { localContentArticles, localContentAvailable } from "@/lib/dev/content-local-access";
import { createFeedbackHandler } from "./feedback-handler.mjs";
import { FeedbackRepository } from "./feedback-repository.mjs";
import { feedbackDatabaseURL } from "./feedback-database.mjs";

export function feedbackEligible(articleId: string, request: Request) {
  if (blogPosts.some(post => "BLOG-" + post.slug === articleId)) return true;
  if (publicContent.list("guide").some(article => article.id === articleId) || publicContent.list("news").some(article => article.id === articleId)) return true;
  return localContentAvailable(request.headers.get("host")) && Object.values(localContentArticles).includes(articleId);
}
export async function articleFeedbackRequest(request: Request, articleId: string) {
  let store = null;
  const origin = process.env.CONTENT_FEEDBACK_ORIGIN ?? "";
  const secret = process.env.CONTENT_FEEDBACK_SECRET ?? "";
  const databaseUrl = feedbackDatabaseURL(process.env.CONTENT_FEEDBACK_DATABASE_URL);
  const ca = process.env.CONTENT_FEEDBACK_DATABASE_CA_PEM;
  if (process.env.CONTENT_FEEDBACK_ENABLED === "true" && origin && secret.length >= 32 && databaseUrl) {
    try { store = new FeedbackRepository(databaseUrl, ca); }
    catch { /* Invalid configuration fails closed without logging credentials. */ }
  }
  const published=(await publicWorkspace()).published??[];
  return createFeedbackHandler({ store, origin, secret, eligible:(id:string,req:Request)=>feedbackEligible(id,req)||published.some(row=>articlePublicId(row.article.id)===id) })(request, articleId);
}
