import { PlusIcon } from "@phosphor-icons/react/dist/ssr";
import { GoogleColorLogoIcon } from "@/components/brand-icons";
import { siteUrl } from "@/lib/metadata";
import s from "./preferred-source.module.css";

export function PreferredSource() {
  const url = `https://www.google.com/preferences/source?q=${encodeURIComponent(new URL(siteUrl).hostname)}`;
  return <div className={s.placement}>
    <a className={s.badge} href={url} target="_blank" rel="noopener noreferrer" aria-label="Add INFIRALS as a preferred source on Google (opens in a new tab)">
      <span className={s.google}><GoogleColorLogoIcon size={20} /></span>
      <span className={s.label}>Add as preferred source</span>
      <PlusIcon className={s.plus} size={16} weight="bold" aria-hidden="true" />
    </a>
  </div>;
}
