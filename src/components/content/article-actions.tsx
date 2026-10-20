import { ArticleFeedback } from "./article-feedback";
import { ArticleShare } from "./article-share";
import { canonicalArticleUrl } from "@/lib/content/sharing";
import s from "./article-actions.module.css";

export function ArticleActions({ articleId, title, path }: { articleId: string; title: string; path: string }) {
  const url = canonicalArticleUrl(path);
  return <div className={s.actions} data-share={!!url}><ArticleFeedback key={articleId} articleId={articleId} />{url && <ArticleShare articleId={articleId} title={title} url={url} />}</div>;
}
