import type { Metadata } from "next";
import { homeMetadata, siteUrl } from "@/lib/metadata";
import { homeSearch } from "@/content/search";
import { Archivo_Narrow, Caveat, Geist, IBM_Plex_Mono, IBM_Plex_Sans_Condensed } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { publicContent } from "@/lib/content/registry";
import { SiteFooter } from "@/components/site-footer";
import { FooterLatestArticles } from "@/components/footer-latest-articles";
import { RouteTransition } from "@/components/route-transition";
import { refreshLayoutBootstrap } from "@/lib/refresh-layout";
import { BrowserPreferences } from "@/components/privacy/browser-preferences";
import { SiteToaster } from "@/components/ui/site-toaster";
import "./globals.css";
import "./home.css";
import "./site-theme.css";
import { SiteThemeProvider } from "@/components/site-theme";
import { siteThemeBootstrap } from "@/lib/site-theme";
import { adsenseConfiguration } from "@/lib/monetization";
import { GoogleAdvertisingConsent } from "@/components/privacy/advertising-consent";
const sans = Archivo_Narrow({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const display = IBM_Plex_Sans_Condensed({ subsets: ["latin"], variable: "--font-display", weight: ["400", "700"], display: "swap" });
const mono = IBM_Plex_Mono({ preload: false, subsets: ["latin"], variable: "--font-mono", weight: ["400", "500", "600", "700"], display: "swap" });
const footerSans = Geist({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-footer-sans", display: "swap" });
const xSkillHandwriting = Caveat({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--xskill-hand",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  ...homeMetadata,
  metadataBase: new URL(siteUrl),
  other: adsenseConfiguration().publisherId ? { "google-adsense-account": adsenseConfiguration().publisherId! } : {},
  verification: {
    other: { "msvalidate.01": "993F8E01450D9EF809CEB77A5F482ACF" },
  },
  title: { default: "INFIRALS | " + homeSearch.title, template: "%s | INFIRALS" },
  alternates: { types: { "application/rss+xml": "/feed.xml" } },
  // Next's file conventions also expose favicon.ico, icon.png and apple-icon.png.
  icons: {
    icon: [{ url: "/favicon.ico", type: "image/x-icon", sizes: "any" }, { url: "/assets/brand/infirals-icon.png", type: "image/png", sizes: "512x512" }],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
};
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const contentNavigation = publicContent.navigation;
  const { publisherId, servingEnabled } = adsenseConfiguration();
  return <html lang="en" suppressHydrationWarning className={`${sans.variable} ${mono.variable} ${display.variable} ${footerSans.variable} ${xSkillHandwriting.variable}`}><head><script dangerouslySetInnerHTML={{ __html: siteThemeBootstrap }} /><script dangerouslySetInnerHTML={{ __html: refreshLayoutBootstrap }} /></head><body id="top"><SiteThemeProvider><BrowserPreferences>{publisherId && <GoogleAdvertisingConsent publisherId={publisherId} servingEnabled={servingEnabled} />}<RouteTransition /><a href="#main" className="skip-link">Skip to content</a><SiteHeader contentNavigation={contentNavigation} />{children}<SiteFooter contentNavigation={contentNavigation} latest={<FooterLatestArticles minecraftGuides={contentNavigation.minecraftGuides} />} /><SiteToaster /></BrowserPreferences></SiteThemeProvider></body></html>;
}

