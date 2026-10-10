import Link from "next/link";
import { pageMetadata } from "@/lib/metadata";
import { CookieSettingsButton } from "@/components/privacy/browser-preferences";

export const metadata = pageMetadata("Privacy & cookies", "How INFIRALS uses notification emails and browser preferences", "/privacy");

export default function PrivacyPage() {
  return <main id="main" className="privacy-page"><div className="privacy-page-inner">
    <h1>Privacy & cookies</h1><p>Updated 10 October 2026</p>
    <h2>Launch announcements</h2><p>When you ask for updates, we store your email, the time and version of your consent, and whether you have confirmed or unsubscribed. Your choice covers INFIRALS launches, including Store, xStudio and xSkills. We send a confirmation first; only confirmed subscribers belong on the launch announcement list.</p>
    <p>Cloudflare hosts the notification service and subscriber database. Resend delivers application emails. We do not sell the subscriber list. We do not enable open or click tracking for these emails.</p>
    <h2>What this browser remembers</h2><p><b>infirals_preferences</b> stores your cookie choice for 180 days. It is essential so we can respect your preference without asking on every page.</p><p>If you allow it, <b>infirals_notify</b> remembers your notification signup for 90 days. It contains a random ID rather than your email and is protected with HttpOnly, Secure and SameSite settings. Forms show only a masked email. Browser cookies are separate from the subscriber list.</p>
    <p>Choosing “Essential only” clears the remembered signup on this browser. It does not unsubscribe your email. “Forget on this browser” also clears browser memory; unsubscribe through the link in your email to stop announcements.</p>
    <h2>Security, analytics & advertising</h2><p>Cloudflare Turnstile checks notification requests to reduce automated abuse. It loads when the signup form is available and may process technical browser information needed for that check. We do not currently install analytics or advertising cookies. Cloudflare and Vercel may process technical service logs to operate and secure the website.</p>
    <h2>Your choices</h2><p>Confirmation links expire after 24 hours. Unconfirmed requests more than seven days past expiry are cleared during subsequent signup activity. Confirmed subscription and unsubscribe records are retained to manage your choices until you request deletion.</p><p>You can unsubscribe using the link in an email. To request access, corrections or deletion, contact <a href="mailto:official@infirals.in">official@infirals.in</a>.</p>
    <CookieSettingsButton /><p><Link href="/">Return home</Link></p>
  </div></main>;
}
