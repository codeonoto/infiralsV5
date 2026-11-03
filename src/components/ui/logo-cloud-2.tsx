import Image from "next/image";
import { PlusIcon } from "@phosphor-icons/react/dist/ssr";
import styles from "./logo-cloud-2.module.css";
const platforms = [
  { slug: "youtube", name: "YouTube" }, { slug: "instagram", name: "Instagram" },
  { slug: "x", name: "X / Twitter" }, { slug: "linkedin", name: "LinkedIn" },
  { slug: "discord", name: "Discord" }, { slug: "threads", name: "Threads" },
  { slug: "twitch", name: "Twitch" }, { slug: "kick", name: "Kick" },
];
export function LogoCloud() {
  return <div className={styles.grid} aria-label="Creator platforms">{platforms.map(({ slug, name }, index) => <div className={styles.cell} key={slug}>
    <div className={`${styles.logo} ${slug === "x" ? styles.symbol : ""}`}><Image className={styles.lightLogo} src={`/assets/creators/platforms/${slug}.svg`} alt={`${name} logo`} fill unoptimized sizes="120px" /><Image className={styles.darkLogo} src={`/assets/creators/platforms/${slug}-dark.svg`} alt="" aria-hidden="true" fill unoptimized sizes="120px" /></div>
    {(index === 0 || index === 2 || index === 4) && <PlusIcon size={24} weight="thin" aria-hidden="true" className={`${styles.plus} ${index === 4 ? styles.mobilePlus : ""}`} />}
    {index === 2 && <PlusIcon size={24} weight="thin" aria-hidden="true" className={`${styles.plus} ${styles.leftPlus}`} />}
  </div>)}</div>;
}
