import Link from "next/link";
import { GuideArticle } from "./guide-article";
import { RoundupArticle } from "./roundup-article";
import { GuidesHome } from "./guides-home";
import { SlidersHorizontalIcon } from "@phosphor-icons/react/dist/ssr";
import { MinecraftGuides, NewsHome } from "./content-listings";
import base from "@/components/ui/page-design.module.css";
import s from "./content-prototype.module.css";

const root = "/dev/content-c1";
export function ContentPrototype({ view }: { view: string }) {
  return <main id="main" className={`${base.page} ${s.page} ${s.guidePage}`}><details className={s.previewOverlay}><summary><SlidersHorizontalIcon size={20} aria-hidden="true" /><span>C1 preview</span></summary><div className={s.previewPanel}><div className={s.notice}><strong>Development only · C1 visual prototype</strong><span>Briefs are not approved articles. Nothing is published.</span></div><nav className={s.previewNav} aria-label="C1 preview layouts">{[["guides", "Guides home"], ["minecraft", "Minecraft"], ["guide", "Guide article"], ["news", "News"], ["roundup", "Roundup article"]].map(([key, label]) => <Link aria-current={view === key ? "page" : undefined} key={key} href={`${root}/${key}`}>{label}</Link>)}</nav></div></details><div className={s.shell}>{view === "guide" ? <GuideArticle /> : view === "roundup" ? <RoundupArticle /> : view === "guides" ? <GuidesHome /> : view === "minecraft" ? <MinecraftGuides /> : <NewsHome />}</div></main>;
}
