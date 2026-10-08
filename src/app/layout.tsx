import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Anton, Barlow_Condensed } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";
import "./home.css";
const sans = Inter({ subsets: ["latin"], variable: "--font-body" });
const display = Anton({ subsets: ["latin"], variable: "--font-display", weight: "400" });
const editorial = Barlow_Condensed({ subsets:["latin"], variable:"--font-editorial", weight:"700", display:"swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });
export const metadata: Metadata = {
  metadataBase: new URL("https://infirals.in"),
  title: { default: "INFIRALS | Play your own game.", template: "%s | INFIRALS" },
  description: "A connected ecosystem for gamers, creators, competitors, digital talent, and learners. Explore INFIRALS and join our community.",
  openGraph: { title: "INFIRALS | Play your own game.", description: "Different paths. One connected community.", type: "website", locale: "en_IN", siteName: "INFIRALS", images: [{url:"/assets/brand/infirals-share.jpg",width:1200,height:630,alt:"INFIRALS infinity and feather logo — Play. Create. Belong."}] },
  twitter: { card: "summary_large_image", images:["/assets/brand/infirals-share.jpg"] },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={`${sans.variable} ${mono.variable} ${display.variable} ${editorial.variable}`}><body id="top"><a href="#main" className="skip-link">Skip to content</a><SiteHeader />{children}<SiteFooter /></body></html>;
}
