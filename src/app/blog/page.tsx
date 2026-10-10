import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { CompanyMotion } from "@/components/company/company-motion";
import { BlogCatalog } from "@/components/blog/blog-catalog";
import styles from "@/components/blog/blog.module.css";

export const metadata: Metadata = pageMetadata("Blog", "Thoughts on gaming, wellbeing, esports, and the communities shaping what comes next.", "/blog");

export default function BlogPage() {
  return <main id="main" className={styles.page} data-blog-page><CompanyMotion>
    <section className={styles.hero} data-nav-tone="dark" data-company-hero><h1 data-company-reveal>BLOG</h1><p data-company-reveal>Thoughts on play, the people behind it,<br/>and the possibilities we can build together.</p></section>
    <section className={styles.chapter} data-nav-tone="white" data-about-chapter aria-label="Articles"><BlogCatalog/></section>
  </CompanyMotion></main>;
}
