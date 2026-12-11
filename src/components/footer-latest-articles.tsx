"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { FooterArticleSection } from "@/lib/content/footer-articles";
import { footerTitleLabel } from "@/lib/content/footer-title";
import editorial from "./site-footer-editorial.module.css";

const categories: FooterArticleSection[] = [
  { title: "Gaming News", href: "/news", articles: [] },
  { title: "Blog", href: "/blog", articles: [] },
  { title: "Guides", href: "/guides", articles: [] },
];

export function FooterLatestArticles({ minecraftGuides }: { minecraftGuides?: boolean }) {
  const [sections, setSections] = useState(categories);
  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/content/latest", { signal: controller.signal, cache: "no-store" })
      .then(response => response.ok ? response.json() : null)
      .then((value: FooterArticleSection[] | null) => {
        if (!Array.isArray(value) || controller.signal.aborted) return;
        setSections(categories.map(category => ({
          ...category,
          articles: value.find(section => section.href === category.href)?.articles ?? [],
        })));
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  return (
    <div className={editorial.latestSections}>
      {sections.map(section => (
        <div key={section.href} className={editorial.latestSection}>
          <Link className={editorial.latestHeading} href={section.href}>{section.title}</Link>
          {(section.articles.length > 0 || (minecraftGuides && section.href === "/guides")) && (
            <ul>
              {minecraftGuides && section.href === "/guides" && (
                <li><Link href="/guides/minecraft">Minecraft Guides</Link></li>
              )}
              {section.articles.map(article => (
                <li key={article.href}>
                  <Link href={article.href} aria-label={article.title}>{footerTitleLabel(article.title)}</Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}
