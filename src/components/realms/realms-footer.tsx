import { contactEmail } from "@/lib/metadata";
import Link from "next/link";
import { discordUrl } from "@/content/site";
import { ArrowUpIcon } from "@phosphor-icons/react/dist/ssr";
import { realmsFontClasses } from "@/app/realms/fonts";
import "@/app/realms/realms.css";
import { CookieSettingsButton } from "@/components/privacy/browser-preferences";

export function RealmsFooter() {
  return <footer className={`realms-footer ${realmsFontClasses}`}>
    <div><Link href="/" className="realms-footer-brand">INFIRALS</Link><span>© 2023-2026</span></div>
    <nav aria-label="Realms footer"><a href={`mailto:${contactEmail}`}>{contactEmail}</a><Link href="/privacy">Privacy &amp; cookies</Link><CookieSettingsButton /><a href={discordUrl} target="_blank" rel="noopener noreferrer">Discord</a><a href="https://www.youtube.com/@infirals" target="_blank" rel="noopener noreferrer">YouTube</a><a href="https://www.instagram.com/infirals/" target="_blank" rel="noopener noreferrer">Instagram</a><a href="https://www.linkedin.com/company/infirals/" target="_blank" rel="noopener noreferrer">LinkedIn</a><a href="#top">Back to top <ArrowUpIcon size={17} aria-hidden="true" /></a></nav>
  </footer>;
}
