import { ArticleFeedback } from "./article-feedback";
import { ArticleShare } from "./article-share";
import { canonicalArticleUrl } from "@/lib/content/sharing";
import s from "./article-actions.module.css";
import { siteUrl } from "@/lib/metadata";
import { adsenseConfiguration } from "@/lib/monetization";
import { ArticleAd } from "./article-ad";

export function ArticleActions({ articleId, title, path }: { articleId: string; title: string; path: string }) {
  const url = canonicalArticleUrl(path);
  const ads = adsenseConfiguration();
  const preferredSourceUrl = `https://www.google.com/preferences/source?q=${encodeURIComponent(new URL(siteUrl).hostname)}`;
  return <>
    <div className={s.preferred}>
      <p>Follow INFIRALS on Google Search</p>
      <a href={preferredSourceUrl} target="_blank" rel="noopener noreferrer">Add INFIRALS as a preferred source</a>
    </div>
    <div className={s.actions} data-share={!!url}><ArticleFeedback key={articleId} articleId={articleId} />{url && <ArticleShare articleId={articleId} title={title} url={url} />}</div>
    {ads.servingEnabled && ads.publisherId && ads.articleSlot && <ArticleAd publisherId={ads.publisherId} slot={ads.articleSlot} />}
  </>;
}
