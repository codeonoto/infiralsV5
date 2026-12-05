import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/ssr";
import styles from "./esports-front-page.module.css";

export function EsportsEditorialLink({ href, children, newTab }: { href:string; children:ReactNode; newTab?:boolean }) {
  return <Link className={styles.editorialLink} href={href} prefetch={false}
    target={newTab ? "_blank" : undefined} rel={newTab ? "noopener noreferrer" : undefined}>
    <span>{children}</span><ArrowUpRightIcon aria-hidden="true" size={16}/>
  </Link>;
}
