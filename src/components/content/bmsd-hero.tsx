import { ArticleIllustration } from "./article-illustration";
import c from "./content.module.css";

export const bmsdArticleDate = "2026-10-18";

// Symbolic generated artwork; the original article cover remains separate.
export function BmsdHeroScene() {
  return <ArticleIllustration articleId="N-ES-BMSD-2026" decorative />;
}

export function BmsdHeroVisual() {
  return <div className={c.bmsdVisual}><BmsdHeroScene /></div>;
}
