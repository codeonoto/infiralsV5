import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import Link from "next/link";
import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/ssr";
import { CompanyMotion } from "@/components/company/company-motion";
import { careerRoles } from "@/content/careers";
import { serializeSchema, webPageSchema } from "@/lib/seo";
import styles from "./page.module.css";
const careersTitle = "Remote Careers in Esports, Events and Media";
const careersDescription = "Explore open remote roles at INFIRALS in esports management, community events, social media and media editing. Roles are planned to start January to April 2027.";
export const metadata: Metadata = pageMetadata(careersTitle, careersDescription, "/careers");
export default function CareersPage() {
  const schema = webPageSchema({ path: "/careers", name: `${careersTitle} | INFIRALS`, description: careersDescription, breadcrumbs: [{ label: "Home", href: "/" }, { label: "Careers", href: "/careers" }] });
  return <main id="main" className={styles.page}><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(schema) }} /><CompanyMotion><header className={styles.hero} data-nav-tone="dark"><h1 data-company-reveal>JOIN THE TEAM.</h1><p>Help us organise teams, run events, and create content for the INFIRALS community.</p><section className={styles.heroRoles} aria-labelledby="open-roles"><div className={styles.roles}><h2 id="open-roles" data-company-reveal>OPEN <br/>ROLES</h2><div className={styles.roleList}>{careerRoles.map(role => <Link href={`/careers/${role.slug}`} className={styles.roleRow} key={role.slug}><strong>{role.title}</strong><span>{role.team}</span><span className={styles.applyLabel}>Apply<ArrowUpRightIcon size={18} aria-hidden="true"/></span></Link>)}</div></div></section></header></CompanyMotion></main>;
}
