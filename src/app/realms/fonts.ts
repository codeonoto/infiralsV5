import { Bodoni_Moda, Pirata_One } from "next/font/google";
import localFont from "next/font/local";

// Open-source stand-ins while the exact reference webfonts are unavailable.
export const realmsDisplay = Bodoni_Moda({ subsets: ["latin"], weight: "900", variable: "--font-realms-display", display: "swap" });
// Keep the same family/weights without Google's intermittently extensionless URLs.
export const realmsBody = localFont({ src: "../../../public/assets/fonts/realms/CormorantGaramond-Latin.woff2", weight: "400 600", variable: "--font-realms-body", display: "swap", adjustFontFallback: "Times New Roman" });
export const realmsMasthead = Pirata_One({ subsets: ["latin"], weight: "400", variable: "--font-realms-masthead", display: "swap" });
export const realmsFontClasses = `${realmsDisplay.variable} ${realmsBody.variable} ${realmsMasthead.variable}`;
