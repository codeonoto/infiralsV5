import { Bodoni_Moda, Cormorant_Garamond, Pirata_One } from "next/font/google";

// Open-source stand-ins while the exact reference webfonts are unavailable.
export const realmsDisplay = Bodoni_Moda({ subsets: ["latin"], weight: "900", variable: "--font-realms-display", display: "swap" });
export const realmsBody = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-realms-body", display: "swap" });
export const realmsMasthead = Pirata_One({ subsets: ["latin"], weight: "400", variable: "--font-realms-masthead", display: "swap" });
export const realmsFontClasses = `${realmsDisplay.variable} ${realmsBody.variable} ${realmsMasthead.variable}`;
