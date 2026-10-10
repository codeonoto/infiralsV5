import { contactEmail } from "@/lib/metadata";
import Link from "next/link";
import { navigation, discordUrl } from "@/content/site";
import { Icon } from "./icon";
import { BrandLogo } from "./brand-logo";
import { CookieSettingsButton } from "@/components/privacy/browser-preferences";
export function LegacyFooter() {
  return <footer className="site-footer shell">
    <div className="footer-top"><div><Link href="/" className="wordmark" aria-label="INFIRALS home"><BrandLogo decorative />INFIRALS</Link><p>Different paths.<br />One connected community.</p></div><nav aria-label="Footer navigation">{navigation.map(item => <Link href={item.href} key={item.href}>{item.label}</Link>)}</nav><a href={discordUrl} target="_blank" rel="noopener noreferrer" className="footer-discord" aria-label="Visit INFIRALS on Discord"><Icon name="discord" size={26} /></a></div>
    <div className="footer-bottom"><span>© 2023-2026 INFIRALS</span><a href={`mailto:${contactEmail}`}>{contactEmail}</a><Link href="/privacy">Privacy &amp; cookies</Link><CookieSettingsButton /><Link href="#top">Back to top <Icon name="arrow" size={16} /></Link></div>
  </footer>;
}
