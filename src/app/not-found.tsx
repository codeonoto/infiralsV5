import Link from "next/link";
import { NotFoundDotGlow } from "@/components/not-found-dot-glow";
import { BrandLogo } from "@/components/brand-logo";
import { ArrowLeftIcon, ArrowUpRightIcon } from "@phosphor-icons/react/dist/ssr";
import page from "@/components/ui/page-design.module.css";
import styles from "./not-found.module.css";
import { Caveat, Outfit, JetBrains_Mono } from "next/font/google";

const outfit = Outfit({ subsets: ["latin"], display: "swap", variable: "--font-404-outfit" });
const mono = JetBrains_Mono({ subsets: ["latin"], display: "swap", weight: "800", variable: "--font-404-mono" });
const handwritten = Caveat({ subsets: ["latin"], display: "swap", variable: "--font-404-hand" });

export default function NotFound() {
  return <main id="main" data-standalone-not-found className={`${page.page} ${styles.page} ${outfit.variable} ${mono.variable} ${handwritten.variable}`}>
    <NotFoundDotGlow className={styles.dotGlow} />
    <div className={styles.content}>
      <section className={styles.card} aria-labelledby="not-found-title">
      <span className={styles.tape} aria-hidden="true" />
      <span className={`${styles.code} ${mono.className}`} aria-hidden="true">404<span className={styles.exclamation}>!</span></span>
      <h1 id="not-found-title">Page not found</h1>
      <p>This page may have moved, or the link may be incorrect.</p>
      <p className={styles.handwritten}>wrong page, right place</p>
      <Link href="/" className={styles.brand} aria-label="INFIRALS home"><BrandLogo decorative /><span>INFIRALS</span></Link>
      <nav className={styles.links} aria-label="Find your way">
        <Link href="/" className={styles.home}><ArrowLeftIcon size={20} aria-hidden="true" />Back to home</Link>
        <Link href="/esports" className={styles.explore}>Explore Esports<ArrowUpRightIcon size={20} aria-hidden="true" /></Link>
        <Link href="/news" className={styles.explore}>Read News<ArrowUpRightIcon size={20} aria-hidden="true" /></Link>
      </nav>
      </section>
      <p className={styles.note}>Check the address, or head back to a familiar page.</p>
    </div>
  </main>;
}
