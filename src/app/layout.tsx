import type { Metadata } from "next";
import { Archivo_Narrow, IBM_Plex_Mono, IBM_Plex_Sans_Condensed } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { RouteTransition } from "@/components/route-transition";
import { refreshLayoutBootstrap } from "@/lib/refresh-layout";
import { BrowserPreferences } from "@/components/privacy/browser-preferences";
import "./globals.css";
import "./home.css";
const sans = Archivo_Narrow({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const display = IBM_Plex_Sans_Condensed({ subsets: ["latin"], variable: "--font-display", weight: ["400", "700"], display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], variable: "--font-mono", weight: ["400", "500", "600", "700"], display: "swap" });
export const metadata: Metadata = {
  metadataBase: new URL("https://infirals.in"),
  title: { default: "Where Play Meets Possibility | INFIRALS", template: "%s | INFIRALS" },
  description: "A connected ecosystem for gamers, creators, competitors, digital talent, and learners. Explore INFIRALS and join our community.",
  icons: { icon: [{ url: "/favicon.ico", type: "image/x-icon", sizes: "32x32" }, { url: "/assets/brand/infirals-icon.png", type: "image/png", sizes: "512x512" }], apple: [{ url: "/apple-icon.png", sizes: "180x180" }] },
  openGraph: { title: "Where Play Meets Possibility | INFIRALS", description: "Different paths. One connected community.", type: "website", locale: "en_IN", siteName: "INFIRALS", images: [{url:"/assets/brand/infirals-icon.png",width:512,height:512,alt:"INFIRALS infinity and feather logo"}] },
  twitter: { card: "summary_large_image", images:["/assets/brand/infirals-share.jpg"] },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning className={`${sans.variable} ${mono.variable} ${display.variable}`}><head><script dangerouslySetInnerHTML={{ __html: refreshLayoutBootstrap }} /></head><body id="top"><BrowserPreferences><RouteTransition /><a href="#main" className="skip-link">Skip to content</a><SiteHeader />{children}<SiteFooter /></BrowserPreferences></body></html>;
}
